import { assemble, chunk, parsePages, moveTo } from './core.js';

const form = document.getElementById('tool');
const cfg = JSON.parse(form.dataset.tool);
const $ = s => form.querySelector(s);
const input = $('input[type=file]'), list = $('#files'), work = $('#work'), status = $('#status'), result = $('#result');
const submit = $('button[type=submit]');
let files = [], items = [], busy = false, picked = new Set(), anchor = null;
const GRID = ['pages', 'merge', 'split'].includes(cfg.kind); // page thumbnails you select, drag and delete
const DICT = JSON.parse(document.getElementById('i18n')?.textContent || '{}'), LANG = document.documentElement.lang;
/** Translates an English string from the page's dictionary and fills {placeholders}. */
export const T = (s, v = {}) => (DICT[s] ?? s).replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m);

export const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
export const say = (msg, bad) => { status.textContent = msg; status.classList.toggle('bad', !!bad); };
export const pdfLib = () => import('/vendor/pdf-lib.js');
export const pdfJs = async () => { const p = await import('/vendor/pdf.js'); p.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.js'; return p; };
export const openView = async bytes => (await pdfJs()).getDocument({ data: bytes.slice(), cMapUrl: '/vendor/cmaps/', cMapPacked: true, standardFontDataUrl: '/vendor/standard_fonts/', wasmUrl: '/vendor/wasm/', iccUrl: '/vendor/iccs/' }).promise;
export const size = n => n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${(n / 1e6).toFixed(1)} MB`;
export const base = name => name.replace(/\.[^.]+$/, '');

export function save(blob, name) {
  const url = URL.createObjectURL(blob), a = el('a', { href: url, download: name, className: 'cta', textContent: T('Download {name}', { name }) });
  result.replaceChildren(a); a.click();
}

// A random id kept in this browser, so the daily free AI quota is per browser rather than per shared mobile address.
const client = () => { try { return localStorage.pk ??= crypto.randomUUID(); } catch { return ''; } };
async function post(slug, data) {
  let r;
  try { r = await fetch('/api/' + slug, { method: 'POST', body: data, headers: { 'x-lang': LANG, 'x-client': client() } }); } catch { throw new Error(T('The server could not be reached. Check that the app is running.')); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || T('The server could not process this file.'));
  return r;
}

/** Reads a PDF and returns its bytes, asking for a password when it is locked. */
export async function readPdf(file) {
  const lib = await pdfLib(); let bytes = new Uint8Array(await file.arrayBuffer());
  for (let msg = T('"{name}" is locked. It is sent to the server only to be unlocked.', { name: file.name }); ;) {
    try { await lib.PDFDocument.load(bytes, { updateMetadata: false }); return bytes; }
    catch (e) { if (!/encrypted/i.test(e.message)) throw new Error(T('"{name}" cannot be read. It may be damaged or not a PDF.', { name: file.name })); }
    const pw = await ask(msg, T('Password'), 'password');
    if (pw === null) throw new Error(T('This PDF needs its password to open.'));
    const d = new FormData(); d.append('files', file); d.append('password', pw);
    try { bytes = new Uint8Array(await (await post('unlock-pdf', d)).arrayBuffer()); } catch (e) { msg = e.message; }
  }
}

/** Small dialog with one field. Resolves to the text, or null when cancelled. */
export function ask(message, label, type = 'text', value = '') {
  return new Promise(resolve => {
    const field = el('input', { type, value, required: true, autocomplete: 'off' });
    const d = el('dialog', {}, el('form', { method: 'dialog' }, el('p', { textContent: message }), el('label', {}, label + ' ', field),
      el('div', { className: 'row' }, el('button', { value: 'ok', textContent: T('OK') }), el('button', { type: 'button', textContent: T('Cancel'), onclick: () => d.close('') }))));
    d.onclose = () => { resolve(d.returnValue === 'ok' ? field.value : null); d.remove(); };
    document.body.append(d); d.showModal();
  });
}

function accept(picked) {
  const good = [], bad = [];
  for (const f of picked) {
    if (!cfg.accept.includes(f.name.split('.').pop().toLowerCase())) bad.push(T('"{name}" is not accepted here. Use: {list}.', { name: f.name, list: cfg.accept.join(', ') }));
    else if (f.size > cfg.max) bad.push(T('"{name}" is over the 100 MB limit.', { name: f.name }));
    else good.push(f);
  }
  say(bad.join(' '), bad.length);
  return good;
}

/** Adds chosen files. On a page grid their pages go in at position `at` (default: the end). */
async function add(chosen, at) {
  const good = accept(chosen); input.value = '';
  if (!good.length || busy) return;
  await guard(async () => {
    if (cfg.kind === 'editor') return startEditor(await readPdf(good[0]), good[0].name);
    files = cfg.multiple ? [...files, ...good] : [good[0]];
    result.replaceChildren();
    if (GRID) {
      const fresh = []; for (const f of good) fresh.push(...await pagesOf(f));
      if (!cfg.multiple) items = [];
      items.splice(at ?? items.length, 0, ...fresh); picked = new Set(); anchor = null;
      return drawPages();
    }
    if (cfg.kind === 'extract') { files[0].bytes = await readPdf(files[0]); say(T('Pages: {n}', { n: await count(files[0].bytes) })); }
    drawList();
  });
}
const count = async b => (await (await pdfLib()).PDFDocument.load(b)).getPageCount();

export async function guard(fn, msg = T('Working…')) {
  busy = true; if (submit) submit.disabled = true; say(msg);
  try { await fn(); if (status.textContent === msg) say(''); } catch (e) { console.error(e); say(T(e.message, e.vars), true); }
  busy = false; ready();
}
const ready = () => { if (submit) submit.disabled = GRID ? !items.length || (cfg.kind === 'merge' && new Set(items.map(i => i.file).filter(Boolean)).size < 2) : !files.length; };

function drawList() {
  const btn = (label, text, onclick, disabled) => { const b = el('button', { type: 'button', textContent: text, title: label, onclick, disabled: !!disabled }); b.setAttribute('aria-label', label); return b; };
  const move = (i, d) => { [files[i], files[i + d]] = [files[i + d], files[i]]; drawList(); };
  list.replaceChildren(...files.map((f, i) => el('li', {}, el('span', { textContent: `${f.name} (${size(f.size)})` }),
    ...(cfg.multiple ? [btn(T('Move {name} up', { name: f.name }), '↑', () => move(i, -1), !i), btn(T('Move {name} down', { name: f.name }), '↓', () => move(i, 1), i === files.length - 1)] : []),
    btn(T('Remove {name}', { name: f.name }), '×', () => { files.splice(i, 1); if (cfg.kind === 'pages') { items = []; work.replaceChildren(); } drawList(); }))));
  if (cfg.multiple && files.length > 1) list.append(el('li', {}, btn(T('Sort files by name'), T('Sort by name'), () => { files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); drawList(); })));
  ready();
}

// ---- Page grid: Organize, Merge and Split. Click selects; Shift or Ctrl/⌘ adds; drag moves the selection; Delete removes it.
async function pagesOf(file) {
  const bytes = await readPdf(file), view = await openView(bytes), doc = await (await pdfLib()).PDFDocument.load(bytes), out = [];
  for (let i = 0; i < view.numPages; i++) out.push({ doc, index: i, rotate: 0, page: await view.getPage(i + 1), file });
  return out;
}
// Thumbnails render only when scrolled into view.
const seen = new IntersectionObserver(es => es.forEach(async e => {
  if (!e.isIntersecting) return;
  seen.unobserve(e.target);
  const { page } = e.target.item, v = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: 300 / Math.max(v.width, v.height) });
  Object.assign(e.target, { width: vp.width, height: vp.height });
  await page.render({ canvasContext: e.target.getContext('2d'), viewport: vp }).promise;
}));
const every = () => Math.max(1, Math.floor(num('every')) || 1);
function remove(list) {
  if (list.length >= items.length) { say(T('A PDF needs at least one page.'), true); return; }
  const i = items.indexOf(list[0]); items = items.filter(x => !list.includes(x)); picked = new Set(); anchor = null;
  return Math.min(i, items.length - 1);
}
// Pages glide from where they were to where they are now (FLIP), unless the visitor asked for reduced motion.
let drag = null;
const rects = grid => new Map(grid ? [...grid.children].map(li => [li.item, li.getBoundingClientRect()]) : []);
function slide(grid, from) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const li of grid.children) {
    const a = from.get(li.item), b = li.getBoundingClientRect();
    if (a && (a.left !== b.left || a.top !== b.top)) li.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
  }
}
function drawPages(focus) {
  const act = (label, text, fn, disabled) => { const b = el('button', { type: 'button', textContent: text, title: label, disabled: !!disabled }); b.setAttribute('aria-label', label); b.onclick = e => { e.stopPropagation(); say(''); const to = fn(); drawPages(to ?? null); }; return b; };
  const swap = (i, j) => { if (items[j]) { const [x] = items.splice(i, 1); items.splice(j, 0, x); return j; } return i; };
  const rtl = getComputedStyle(work).direction === 'rtl', after = (e, li) => { const r = li.getBoundingClientRect(); return (e.clientX > r.left + r.width / 2) !== rtl; };
  const part = cfg.kind === 'split' && every();
  const bar = el('div', { className: 'row' },
    act(T('Rotate all pages right'), T('Rotate all') + ' ↻', () => items.forEach(i => { i.rotate += 90; })),
    act(T('Select all'), T('Select all'), () => { picked = new Set(items); }),
    act(T('Delete selected pages'), T('Delete selected'), () => remove([...picked]), !picked.size),
    ...(cfg.kind === 'merge' ? [act(T('Sort files by name'), T('Sort by name'), () => { items.sort((a, b) => (a.file?.name ?? '').localeCompare(b.file?.name ?? '', undefined, { numeric: true })); })] : []));
  const hint = el('p', { className: 'hint', textContent: T('Drag pages to reorder them. Click to select, Shift or Ctrl/⌘ to select more, Delete to remove.') });
  const grid = el('ol', { className: 'pages' }, ...items.map((it, i) => {
    it.canvas ??= it.page ? Object.assign(el('canvas'), { item: it }) : el('div', { className: 'blank', textContent: T('Blank') });
    it.canvas.style.transform = `rotate(${it.rotate}deg)`;
    if (it.page && !it.drawn) { it.drawn = true; seen.observe(it.canvas); }
    const n = i + 1, li = el('li', { draggable: true, tabIndex: -1 }, ...(part && i % part === 0 ? [el('b', { className: 'part', textContent: T('Part {n}', { n: i / part + 1 }) })] : []),
      el('div', { className: 'thumb' }, it.canvas), el('span', { textContent: T('Page {n}', { n }) }), ...(cfg.kind === 'merge' && it.file ? [el('small', { textContent: it.file.name, title: it.file.name })] : []),
      el('div', { className: 'row' },
        act(T('Move page {n} earlier', { n }), rtl ? '→' : '←', () => swap(i, i - 1)), act(T('Move page {n} later', { n }), rtl ? '←' : '→', () => swap(i, i + 1)),
        act(T('Rotate page {n} right', { n }), '↻', () => { it.rotate += 90; return i; }),
        act(T('Duplicate page {n}', { n }), '⧉', () => { items.splice(i + 1, 0, { ...it, canvas: null, drawn: false }); return i + 1; }),
        act(T('Insert a blank page after page {n}', { n }), '+', () => { const v = it.page?.getViewport({ scale: 1 }); items.splice(i + 1, 0, { blank: it.blank || [v.width, v.height], rotate: 0 }); return i + 1; }),
        act(T('Delete page {n}', { n }), '×', () => remove([it]))));
    li.setAttribute('aria-selected', picked.has(it));
    if (part && Math.floor(i / part) % 2) li.classList.add('alt');
    li.onclick = e => {
      if (e.shiftKey && anchor != null) picked = new Set(items.slice(Math.min(anchor, i), Math.max(anchor, i) + 1));
      else if (e.metaKey || e.ctrlKey) { picked.has(it) ? picked.delete(it) : picked.add(it); anchor = i; }
      else { picked = new Set([it]); anchor = i; }
      drawPages(i);
    };
    li.item = it;
    li.ondragstart = e => {
      if (!picked.has(it)) { picked = new Set([it]); anchor = i; grid.querySelectorAll('li').forEach((x, j) => x.setAttribute('aria-selected', j === i)); }
      e.dataTransfer.setData('text/page', ''); e.dataTransfer.effectAllowed = 'move'; drag = { base: items.slice(), dropped: false, calm: 0 };
      setTimeout(() => grid.querySelectorAll('[aria-selected=true]').forEach(x => x.classList.add('lifted'))); // after the browser has taken the drag image
    };
    li.ondragend = () => { const d = drag; drag = null; if (d && !d.dropped) drawPages(); }; // cancelled: pages slide back
    const clear = () => li.classList.remove('drop-before', 'drop-after');
    li.ondragover = e => {
      const t = e.dataTransfer.types;
      if (drag && t.includes('text/page')) { // other pages make room while you drag
        e.preventDefault(); e.stopPropagation();
        if (picked.has(it) || performance.now() < drag.calm) return;
        const next = moveTo(drag.base, picked, it, after(e, li)), lis = [...grid.children];
        if (next.every((x, j) => lis[j].item === x)) return;
        drag.calm = performance.now() + 150; // let the slide settle before measuring again
        const byItem = new Map(lis.map(x => [x.item, x])), from = rects(grid);
        grid.append(...next.map(x => byItem.get(x))); slide(grid, from);
        return;
      }
      if (!(t.includes('Files') && cfg.multiple)) return;
      e.preventDefault(); e.stopPropagation(); const a = after(e, li); li.classList.toggle('drop-after', a); li.classList.toggle('drop-before', !a);
    };
    li.ondragleave = clear;
    li.ondrop = e => {
      const a = after(e, li); clear();
      if (e.dataTransfer.files.length && cfg.multiple) { e.preventDefault(); e.stopPropagation(); return add([...e.dataTransfer.files], i + a); } // a PDF from the desktop goes in here
    };
    return li;
  }));
  grid.ondragover = e => { if (drag) e.preventDefault(); };
  grid.ondrop = e => { if (!drag || !e.dataTransfer.types.includes('text/page')) return; e.preventDefault(); drag.dropped = true; drag = null; items = [...grid.children].map(x => x.item); drawPages(items.indexOf([...picked][0])); };
  grid.onkeydown = e => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && picked.size) { e.preventDefault(); say(''); drawPages(remove([...picked]) ?? null); }
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); picked = new Set(items); drawPages(); }
  };
  const from = rects(work.querySelector('.pages'));
  work.replaceChildren(bar, hint, grid); slide(grid, from); form.classList.toggle('has-pages', items.length > 0); result.replaceChildren(); // an earlier download no longer matches
  if (focus != null) grid.children[focus]?.focus();
  ready();
}
if (form.elements.every) form.elements.every.oninput = () => items.length && drawPages();

// ---- Run
const pdf = b => new Blob([b], { type: 'application/pdf' });
const num = n => Number(form.elements[n]?.value) || 0;
async function local() {
  const lib = await pdfLib(), name = base(files[0].name), load = b => lib.PDFDocument.load(b);
  if (cfg.kind === 'pages') return save(pdf(await assemble(lib, items, ['top', 'right', 'bottom', 'left'].map(num))), `${name}-edited.pdf`);
  if (cfg.kind === 'merge') return save(pdf(await assemble(lib, items)), 'merged.pdf');
  if (cfg.kind === 'split') {
    const { zipSync } = await import('/vendor/fflate.js'), out = {}, parts = chunk(items.length, every());
    for (const [i, ix] of parts.entries()) out[`${name}-${String(i + 1).padStart(String(parts.length).length, '0')}.pdf`] = await assemble(lib, ix.map(j => items[j]));
    return save(new Blob([zipSync(out, { level: 0 })], { type: 'application/zip' }), `${name}-split.zip`);
  }
  const doc = await load(files[0].bytes), n = doc.getPageCount(), pick = ix => assemble(lib, ix.map(index => ({ doc, index })));
  return save(pdf(await pick(parsePages(form.elements.pages.value, n))), `${name}-pages.pdf`);
}
async function remote() {
  if (form.elements.password2 && form.elements.password.value !== form.elements.password2.value) throw new Error(T('The passwords differ.'));
  const data = new FormData(form); data.delete('files'); files.forEach(f => data.append('files', f));
  const r = await post(cfg.slug, data);
  if (cfg.op === 'ai') { const { text, left } = await r.json(); if (left !== undefined) say(T('Free AI requests left today: {n}', { n: left })); return result.replaceChildren(el('div', { className: 'answer', textContent: text }), el('p', { className: 'ai-label', textContent: T('Created by PaperKit AI. It can make mistakes, so check important facts.') }), el('button', { type: 'button', textContent: T('Copy'), onclick: () => navigator.clipboard.writeText(text).then(() => say(T('Copied.'))) })); }
  const blob = await r.blob();
  save(blob, decodeURIComponent(r.headers.get('content-disposition').split("''")[1]));
  if (cfg.op === 'compress') say(blob.size < files[0].size ? T('{from} → {to} ({pct}% smaller)', { from: size(files[0].size), to: size(blob.size), pct: Math.round(100 - blob.size / files[0].size * 100) }) : T('This file is already as small as it gets ({size}), so you received the original.', { size: size(blob.size) }));
}
form.onsubmit = e => { e.preventDefault(); if (!busy && cfg.kind !== 'editor') { result.replaceChildren(); guard(cfg.kind === 'server' ? remote : local); } };

async function startEditor(bytes, name) { const { edit } = await import('./editor.js'); await edit(form, bytes, name, cfg.start); }
input.onchange = () => add([...input.files]);
const drop = $('.drop');
form.ondragover = e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); drop.classList.add('over'); } };
form.ondragleave = () => drop.classList.remove('over');
form.ondrop = e => { drop.classList.remove('over'); if (e.dataTransfer.files.length) { e.preventDefault(); add([...e.dataTransfer.files]); } };
if ($('#blank')) $('#blank').onclick = () => guard(async () => { const d = await (await pdfLib()).PDFDocument.create(); d.addPage([595.28, 841.89]); await startEditor(await d.save(), 'document.pdf'); });
