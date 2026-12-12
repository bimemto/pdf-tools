import { el, say, guard, save, ask, base, openView, pdfLib, pdfJs, T } from './app.js';
import { applyMarks, strokes, LINE } from './core.js';

const TOOLS = [['select', T('Move')], ['text', T('Add text')], ['edit', T('Edit text')], ['highlight', T('Highlight')], ['draw', T('Draw')], ['line', T('Line')], ['arrow', T('Arrow')], ['rect', T('Box')], ['ellipse', T('Ellipse')], ['check', T('Check')], ['cross', T('Cross')], ['whiteout', T('Whiteout')], ['link', T('Link')], ['image', T('Image')], ['sign', T('Sign')]];
const SVG = 'http://www.w3.org/2000/svg';
let font;

export async function edit(form, bytes, name, start) {
  let marks = [], past = [], future = [], tool = 'select', color = '#111111', width = 2, textSize = 14, zoom = 1, picked = null, view, sheets = [], nextId = 1, placing = null, dirty = false;
  const fields = {};
  if (!font) {
    font = await (await fetch('/vendor/font.ttf')).arrayBuffer();
    document.fonts.add(await new FontFace('PaperKit Text', font.slice()).load());
    await new Promise((ok, no) => document.head.append(el('script', { src: '/vendor/fontkit.js', onload: ok, onerror: () => no(new Error(T('The editor could not load.'))) })));
  }

  // ---- History: marks are never mutated in place, so snapshots are cheap.
  const commit = next => { past.push(marks); future = []; marks = next; dirty = true; draw(); };
  const change = (m, o) => commit(marks.map(x => x.id === m.id ? { ...x, ...o } : x));
  const travel = (from, to) => { if (from.length) { to.push(marks); marks = from.pop(); picked = null; draw(); } };
  const remove = () => { if (picked) { const id = picked; picked = null; commit(marks.filter(m => m.id !== id)); } };

  // ---- Toolbar
  const button = (label, onclick, extra = {}) => el('button', { type: 'button', textContent: label, onclick, ...extra });
  const toolButtons = TOOLS.map(([id, label]) => button(label, () => choose(id)));
  const undo = button(T('Undo'), () => travel(past, future)), redo = button(T('Redo'), () => travel(future, past)), del = button(T('Delete'), remove);
  const restyle = o => { const m = marks.find(x => x.id === picked); if (m && !['image', 'link', 'whiteout'].includes(m.type)) change(m, o); };
  const colorIn = el('input', { type: 'color', value: color, onchange: () => { color = colorIn.value; restyle({ color }); } });
  const sizeIn = el('input', { type: 'number', min: 1, max: 144, value: textSize, onchange: () => { const v = Math.min(144, Math.max(1, +sizeIn.value || 1)); if (isText()) textSize = v; else width = v; restyle({ size: v }); } });
  const isText = () => { const m = marks.find(x => x.id === picked); return m ? m.type === 'text' : ['text', 'edit', 'select'].includes(tool); };
  const zoomBy = f => { zoom = Math.min(4, Math.max(0.25, zoom * f)); layout(); };
  const bar = el('div', { className: 'toolbar' }, ...toolButtons, el('label', {}, T('Color') + ' ', colorIn), el('label', {}, T('Size') + ' ', sizeIn), undo, redo, del,
    button(T('Zoom out'), () => zoomBy(0.8)), button(T('Zoom in'), () => zoomBy(1.25)), button(T('Add page'), addPage), button(T('Print'), print), button(T('Download'), download, { className: 'cta' }));
  bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', T('Editor tools'));
  const thumbs = el('nav', { className: 'thumbs' }), stage = el('div', { className: 'stage' }), root = el('div', { className: 'editor' }, bar, thumbs, stage);
  thumbs.setAttribute('aria-label', T('Pages'));

  function choose(id) {
    tool = id; placing = null; picked = null;
    if (id === 'highlight') colorIn.value = color = '#ffd400'; else if (color === '#ffd400') colorIn.value = color = '#111111';
    if (id === 'image') return pickImage(place);
    if (id === 'sign') return signDialog(place);
    say({ edit: T('Click a line of text to replace it.'), text: T('Click where the text should start.'), whiteout: T('Whiteout only hides content. Do not use it to remove secrets.'), link: T('Drag over the area that should open a link.') }[id] || '');
    draw();
  }
  const place = img => { if (!img) { tool = 'select'; return draw(); } placing = img; say(T('Click the page where it should go.')); draw(); };

  // ---- Pages
  const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); e.target.paint(); } }), { rootMargin: '600px' });
  const paint = async (page, canvas, scale, mode) => {
    const vp = page.getViewport({ scale: scale * devicePixelRatio });
    Object.assign(canvas, { width: vp.width, height: vp.height });
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp, annotationMode: mode }).promise;
  };
  async function open() {
    view = await openView(bytes); sheets = []; thumbs.replaceChildren(); stage.replaceChildren();
    const { AnnotationMode } = await pdfJs();
    for (let i = 0; i < view.numPages; i++) {
      const page = await view.getPage(i + 1), v = page.getViewport({ scale: 1 }), layer = el('div', { className: 'layer' }), box = el('div', { className: 'sheet' }, layer);
      const s = { i, page, w: v.width, h: v.height, layer, box, mode: AnnotationMode.ENABLE_FORMS };
      box.paint = async () => { const c = el('canvas'); await paint(page, c, zoom, s.mode); box.querySelector(':scope > canvas')?.remove(); box.prepend(c); };
      const tc = el('canvas'), tb = button('', () => box.scrollIntoView({ behavior: 'smooth' })); tb.append(tc, `${i + 1}`); tb.setAttribute('aria-label', T('Go to page {n}', { n: i + 1 }));
      tb.paint = () => paint(page, tc, 110 / v.width, s.mode); thumbs.append(tb); near.observe(tb);
      layer.onpointerdown = e => down(e, s); stage.append(box); sheets.push(s);
      await addFields(s);
    }
    layout();
  }
  function layout() {
    for (const s of sheets) { Object.assign(s.box.style, { width: s.w * zoom + 'px', height: s.h * zoom + 'px' }); s.layer.style.transform = `scale(${zoom})`; Object.assign(s.layer.style, { width: s.w + 'px', height: s.h + 'px' }); near.unobserve(s.box); near.observe(s.box); }
    draw();
  }
  async function addFields(s) {
    const vp = s.page.getViewport({ scale: 1 });
    for (const a of await s.page.getAnnotations()) {
      if (a.subtype !== 'Widget' || a.readOnly || a.hidden || !a.fieldName || a.pushButton || a.fieldType === 'Sig') continue;
      const [x1, y1] = vp.convertToViewportPoint(a.rect[0], a.rect[1]), [x2, y2] = vp.convertToViewportPoint(a.rect[2], a.rect[3]);
      const saved = fields[a.fieldName], put = v => { fields[a.fieldName] = v; dirty = true; };
      let f;
      if (a.checkBox) f = el('input', { type: 'checkbox', checked: saved ?? (a.fieldValue && a.fieldValue !== 'Off'), onchange: () => put(f.checked) });
      else if (a.radioButton) f = el('input', { type: 'radio', name: 'pdf:' + a.fieldName, checked: (saved ?? a.fieldValue) === a.buttonValue, onchange: () => put(a.buttonValue) });
      else if (a.fieldType === 'Ch') { f = el('select', { onchange: () => put(f.value) }, ...a.options.map(o => el('option', { value: o.displayValue, textContent: o.displayValue }))); f.value = saved ?? [a.fieldValue].flat()[0] ?? ''; }
      else f = el(a.multiLine ? 'textarea' : 'input', { value: saved ?? a.fieldValue ?? '', oninput: () => put(f.value), ...(a.maxLen > 0 && { maxLength: a.maxLen }) });
      f.className = 'field'; f.setAttribute('aria-label', a.alternativeText || a.fieldName); f.onpointerdown = e => e.stopPropagation();
      const h = Math.abs(y2 - y1);
      Object.assign(f.style, { left: Math.min(x1, x2) + 'px', top: Math.min(y1, y2) + 'px', width: Math.abs(x2 - x1) + 'px', height: h + 'px', fontSize: Math.min(12, h * 0.7) + 'px' });
      s.layer.append(f);
    }
  }

  // ---- Drawing marks on screen
  function node(m) {
    const n = el('div', { className: `mark ${m.type}`, tabIndex: 0 }); n.setAttribute('role', 'group'); n.setAttribute('aria-label', T('{type} mark. Arrow keys move it, Delete removes it.', { type: (TOOLS.find(t => t[0] === m.type) || [, m.type])[1] }));
    if (m.id === picked) n.classList.add('picked');
    Object.assign(n.style, { left: m.x + 'px', top: m.y + 'px', width: m.w + 'px', height: m.h + 'px' });
    if (m.type === 'text') { Object.assign(n.style, { width: 'auto', height: 'auto', color: m.color, fontSize: m.size + 'px', lineHeight: LINE }); n.textContent = m.text; n.ondblclick = () => type(m); }
    else if (m.type === 'image') n.append(el('img', { src: m.src, alt: '', draggable: false }));
    else if (m.type === 'highlight') n.style.background = m.color;
    else if (m.type === 'rect' || m.type === 'ellipse') n.style.outline = `${m.size}px solid ${m.color}`, n.style.outlineOffset = `${-m.size / 2}px`, m.type === 'ellipse' && (n.style.borderRadius = '50%');
    else {
      const svg = document.createElementNS(SVG, 'svg');
      for (const p of strokes({ ...m, x: 0, y: 0 })) { const l = document.createElementNS(SVG, 'polyline'); for (const [k, v] of Object.entries({ points: p.map(q => q.join()).join(' '), fill: 'none', stroke: m.color, 'stroke-width': m.size, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) l.setAttribute(k, v); svg.append(l); }
      n.append(svg);
    }
    if (m.id === picked && m.type !== 'text') { const h = el('span', { className: 'handle' }); h.onpointerdown = e => drag(e, m, true); n.append(h); }
    n.onpointerdown = e => { if (tool !== 'select') return; picked = m.id; drag(e, m, false); };
    n.onkeydown = e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (e.target !== n) return;
      if (d) { e.preventDefault(); picked = m.id; change(m, { x: m.x + d[0] * (e.shiftKey ? 10 : 1), y: m.y + d[1] * (e.shiftKey ? 10 : 1) }); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); picked = m.id; remove(); }
      else if (e.key === 'Enter' && m.type === 'text') { e.preventDefault(); type(m); }
    };
    return n;
  }
  function draw() {
    for (const s of sheets) {
      s.layer.querySelectorAll('.mark, .cover').forEach(n => n.remove());
      for (const m of marks.filter(m => m.page === s.i)) {
        if (m.cover) { const c = el('div', { className: 'cover' }); Object.assign(c.style, { left: m.cover.x + 'px', top: m.cover.y + 'px', width: m.cover.w + 'px', height: m.cover.h + 'px' }); s.layer.append(c); }
        const n = node(m); s.layer.append(n); if (m.id === picked) n.focus({ preventScroll: true });
      }
      s.layer.classList.toggle('drawing', tool !== 'select');
    }
    toolButtons.forEach((b, i) => b.setAttribute('aria-pressed', TOOLS[i][0] === tool));
    undo.disabled = !past.length; redo.disabled = !future.length; del.disabled = !picked;
    const m = marks.find(x => x.id === picked); if (m?.color) colorIn.value = m.color;
    sizeIn.value = m?.size || (isText() ? textSize : width);
  }

  // ---- Pointer input
  const point = (e, s) => { const r = s.layer.getBoundingClientRect(); return [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom]; };
  function track(e, move, up) {
    e.preventDefault(); e.stopPropagation();
    const stop = ev => { removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); up(ev); };
    addEventListener('pointermove', move); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
  }
  function drag(e, m, resize) {
    const before = marks; let next = m;
    track(e, ev => {
      const dx = (ev.clientX - e.clientX) / zoom, dy = (ev.clientY - e.clientY) / zoom;
      if (resize) { const w = Math.max(6, m.w + dx); next = { ...m, w, h: m.type === 'image' ? w * m.h / m.w : Math.max(6, m.h + dy) }; } else next = { ...m, x: m.x + dx, y: m.y + dy };
      marks = before.map(x => x.id === m.id ? next : x); draw();
    }, () => { marks = before; if (next !== m) commit(before.map(x => x.id === m.id ? next : x)); else draw(); });
  }
  const create = m => { const n = { id: nextId++, size: width, color, ...m }; picked = n.id; tool = 'select'; commit([...marks, n]); return n; };

  async function down(e, s) {
    if (e.button || e.target.closest('.typing')) return;
    const [x, y] = point(e, s), page = s.i;
    if (tool === 'select') { if (e.target === s.layer) { picked = null; draw(); } return; }
    if (placing) { e.preventDefault(); const p = placing; placing = null; say(''); return create({ type: 'image', page, src: p.src, w: p.w, h: p.h, x: x - p.w / 2, y: y - p.h / 2 }); }
    if (tool === 'text') { e.preventDefault(); return type({ type: 'text', page, x, y: y - textSize * 0.6, size: textSize, color, text: '' }); }
    if (tool === 'edit') { e.preventDefault(); return editLine(s, x, y); }
    if (tool === 'check' || tool === 'cross') { e.preventDefault(); return create({ type: tool, page, x: x - 8, y: y - 8, w: 16, h: 16 }); }
    if (['image', 'sign'].includes(tool)) return;
    const kind = tool, pts = [[x, y]]; let m;
    const preview = el('div'); s.layer.append(preview);
    track(e, ev => {
      const [a, b] = point(ev, s);
      if (kind === 'draw') pts.push([a, b]); else pts[1] = [a, b];
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), X = Math.min(...xs), Y = Math.min(...ys), w = Math.max(...xs) - X, h = Math.max(...ys) - Y;
      m = { type: kind, page, x: X, y: Y, w, h, size: width, color };
      if (kind === 'draw') m.points = pts.map(([p, q]) => [w ? (p - X) / w : 0, h ? (q - Y) / h : 0]); else { m.flipX = a < x; m.flipY = b < y; }
      preview.replaceChildren(node(m));
    }, async () => {
      preview.remove();
      if (!m || (m.w < 3 && m.h < 3)) return;
      if (kind === 'link') {
        const href = await ask(T('Where should this area lead?'), T('Web address'), 'url', 'https://');
        if (href === null) return;
        let u; try { u = new URL(href); } catch {}
        if (!u || !['http:', 'https:', 'mailto:'].includes(u.protocol)) return say(T('Enter a full address that starts with https://'), true);
        m.href = u.href;
      }
      create(m); if (kind === 'draw') { tool = 'draw'; picked = null; draw(); }
    });
  }

  // ---- Text
  function type(m) {
    const s = sheets[m.page], box = el('div', { className: 'mark text typing', contentEditable: 'plaintext-only', spellcheck: false });
    box.setAttribute('role', 'textbox'); box.setAttribute('aria-label', T('Text')); box.setAttribute('aria-multiline', 'true');
    Object.assign(box.style, { left: m.x + 'px', top: m.y + 'px', width: 'auto', height: 'auto', color: m.color, fontSize: m.size + 'px', lineHeight: LINE });
    box.textContent = m.text;
    if (m.id) { picked = null; const keep = marks; marks = marks.map(x => x.id === m.id ? { ...x, text: '' } : x); draw(); marks = keep; }
    let cover; if (m.cover && !m.id) { cover = el('div', { className: 'cover' }); Object.assign(cover.style, { left: m.cover.x + 'px', top: m.cover.y + 'px', width: m.cover.w + 'px', height: m.cover.h + 'px' }); s.layer.append(cover); }
    s.layer.append(box); box.focus(); getSelection().selectAllChildren(box);
    box.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') box.blur(); };
    box.onblur = () => {
      const text = box.innerText.replace(/\r/g, '').replace(/\n$/, ''); box.remove(); cover?.remove(); tool = 'select';
      if (m.id) text.trim() || m.cover ? change(m, { text }) : commit(marks.filter(x => x.id !== m.id));
      else if (m.cover ? text !== m.text : text.trim()) create({ ...m, text }); else draw();
      say('');
    };
  }
  async function editLine(s, x, y) {
    const vp = s.page.getViewport({ scale: 1 }), { Util } = await pdfJs();
    const runs = (await s.page.getTextContent()).items.filter(t => t.str?.trim()).map(t => { const m = Util.transform(vp.transform, t.transform), h = Math.hypot(m[2], m[3]); return { str: t.str, x: m[4], base: m[5], h, w: t.width, flat: Math.abs(m[1]) < 0.01 * h }; });
    const hit = runs.find(r => x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.base - r.h && y <= r.base + r.h * 0.3);
    if (!hit) return say(T('There is no editable text here. Scans need OCR, or use Add text.'), true);
    if (!hit.flat) return say(T('Rotated text cannot be edited. Use Whiteout and Add text.'), true);
    // Join neighbours on the same baseline into one line.
    const row = runs.filter(r => r.flat && Math.abs(r.base - hit.base) < hit.h * 0.2).sort((a, b) => a.x - b.x), at = row.indexOf(hit); let a = at, b = at;
    const gap = (l, r) => r.x - (l.x + l.w) < hit.h * 1.5;
    while (a > 0 && gap(row[a - 1], row[a])) a--; while (b < row.length - 1 && gap(row[b], row[b + 1])) b++;
    const line = row.slice(a, b + 1), text = line.reduce((t, r, i) => t + (i && r.x - (line[i - 1].x + line[i - 1].w) > hit.h * 0.15 && !t.endsWith(' ') ? ' ' : '') + r.str, '');
    const last = line.at(-1), size = Math.round(hit.h * 10) / 10;
    type({ type: 'text', page: s.i, text, size, color: '#111111', x: line[0].x, y: hit.base - size * 0.93, cover: { x: line[0].x - 1, y: hit.base - hit.h * 0.95, w: last.x + last.w - line[0].x + 2, h: hit.h * 1.25 } });
  }

  // ---- Images and signatures (all become PNG, so the PDF step handles one format)
  const fit = (canvas, max) => { const k = Math.min(1, max / Math.max(canvas.width, canvas.height)); return { src: canvas.toDataURL('image/png'), w: canvas.width * k, h: canvas.height * k }; };
  async function toCanvas(file) {
    const b = await createImageBitmap(file).catch(() => { throw new Error(T('This picture cannot be read. Use JPG, PNG or WebP.')); });
    const k = Math.min(1, 3000 / Math.max(b.width, b.height)), c = el('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) });
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c;
  }
  function pickImage(done, max = 240) {
    const i = el('input', { type: 'file', accept: 'image/*' }); i.oncancel = () => done(null);
    i.onchange = () => toCanvas(i.files[0]).then(c => done(fit(c, max)), e => { done(null); say(e.message, true); }); i.click();
  }
  function trim(c) {
    const { data, width: W, height: H } = c.getContext('2d').getImageData(0, 0, c.width, c.height); let l = W, t = H, r = -1, b = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3]) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
    if (r < 0) return null;
    const o = el('canvas', { width: r - l + 1, height: b - t + 1 }); o.getContext('2d').drawImage(c, -l, -t); return o;
  }
  function signDialog(done) {
    const pad = el('canvas', { width: 900, height: 300, className: 'pad' }), g = pad.getContext('2d'), name = el('input', { placeholder: T('Type your name'), maxLength: 60 }), note = el('p'); note.setAttribute('role', 'alert');
    Object.assign(g, { lineWidth: 5, lineCap: 'round', lineJoin: 'round', strokeStyle: '#12235a', fillStyle: '#12235a' });
    const clear = () => { g.clearRect(0, 0, 900, 300); }, pos = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * 900 / r.width, (e.clientY - r.top) * 300 / r.height]; };
    pad.onpointerdown = e => { g.beginPath(); g.moveTo(...pos(e)); track(e, ev => { g.lineTo(...pos(ev)); g.stroke(); }, () => {}); };
    name.oninput = () => { clear(); let px = 130; do g.font = `italic ${px}px "Snell Roundhand","Segoe Script","Brush Script MT",cursive`; while (g.measureText(name.value).width > 860 && (px -= 5) > 20); g.fillText(name.value, 20, 180); };
    let out = null;
    const d = el('dialog', {}, el('h2', { textContent: T('Add a signature') }), el('p', { textContent: T('Draw in the box, type your name, or upload a picture.') }), pad, el('label', {}, T('Name') + ' ', name), note, el('div', { className: 'row' },
      button(T('Upload picture'), () => pickImage(i => { if (i) { out = i; d.close(); } }, 160)), button(T('Clear'), () => { name.value = ''; clear(); }), button(T('Cancel'), () => d.close()),
      button(T('Add'), () => { const c = trim(pad); if (!c) { note.textContent = T('The signature is empty.'); return; } out = fit(c, 160); d.close(); }, { className: 'cta' })));
    pad.setAttribute('aria-label', T('Signature drawing area')); d.onclose = () => { d.remove(); done(out); }; document.body.append(d); d.showModal();
  }

  // ---- Output
  const build = async () => applyMarks(await pdfLib(), window.fontkit, font, bytes, marks, fields);
  function download() { guard(async () => { save(new Blob([await build()], { type: 'application/pdf' }), `${base(name)}-edited.pdf`); dirty = false; }, T('Saving…')); }
  function print() {
    const w = window.open('', '_blank'); // opened inside the click, or the browser blocks it
    if (!w) return say(T('The browser blocked the print window. Allow pop-ups, or download and print.'), true);
    guard(async () => { try { w.location = URL.createObjectURL(new Blob([await build()], { type: 'application/pdf' })); } catch (e) { w.close(); throw e; } }, T('Preparing to print…'));
    say(T('The document opens in a new tab. Print it from there.'));
  }
  function addPage() { guard(async () => { const d = await (await pdfLib()).PDFDocument.load(bytes), s = sheets.at(-1); d.addPage([s.w, s.h]); bytes = await d.save(); dirty = true; await open(); sheets.at(-1).box.scrollIntoView(); }); }

  root.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.target.matches('input,textarea')) { e.preventDefault(); e.shiftKey ? travel(future, past) : travel(past, future); } });
  addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
  form.querySelector('.drop').hidden = true; form.querySelector('#blank')?.remove(); form.querySelector('#work').replaceChildren(root); document.body.classList.add('editing');
  zoom = Math.min(1.4, Math.max(0.4, (stage.clientWidth - 40) / 595));
  await open();
  if (start) choose(start); else draw();
}
