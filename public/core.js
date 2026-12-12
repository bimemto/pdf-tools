// PDF logic with no DOM access, shared by the browser and the tests. `lib` is the pdf-lib module.
const T = s => s; // marks text for translation; the page's guard() translates the error it shows

/** "1,3-5" -> [0,2,3,4]. Throws a readable message when a page is invalid. */
export function parsePages(text, count) {
  const out = [];
  for (const part of text.split(',').map(s => s.trim()).filter(Boolean)) {
    const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part), a = m && +m[1], b = m && +(m[2] ?? m[1]);
    if (!m || a < 1 || b > count || a > b) throw Object.assign(new Error(T('"{part}" is not valid. Use pages 1-{count}, for example 1,3-5.')), { vars: { part, count } });
    for (let i = a; i <= b; i++) out.push(i - 1);
  }
  if (!out.length) throw Object.assign(new Error(T('Enter at least one page, from 1-{count}.')), { vars: { count } });
  return out;
}

/** Builds a PDF from items: { doc, index, rotate } or { blank: [w, h] }. trim = visible sides [top, right, bottom, left]. */
// ponytail: copied pages keep the look of form fields but lose the form; edit the page tree in place if fields must survive.
export async function assemble(lib, items, trim = [0, 0, 0, 0]) {
  const out = await lib.PDFDocument.create();
  for (const it of items) {
    if (it.blank) { const p = out.addPage(it.blank); if (it.rotate) p.setRotation(lib.degrees(it.rotate % 360)); continue; }
    const [p] = await out.copyPages(it.doc, [it.index]);
    const r = (((p.getRotation().angle + (it.rotate || 0)) % 360) + 360) % 360;
    p.setRotation(lib.degrees(r));
    if (trim.some(Boolean)) {
      const [t, ri, b, l] = [0, 1, 2, 3].map(i => trim[(i + r / 90) % 4]), c = p.getCropBox();
      if (c.width - l - ri < 1 || c.height - t - b < 1) throw new Error(T('These margins are larger than the page.'));
      p.setCropBox(c.x + l, c.y + b, c.width - l - ri, c.height - t - b);
    }
    out.addPage(p);
  }
  return out.save();
}

/** Moves the picked items, in their current order, next to target: before it, or after it when `after` is true. */
export function moveTo(items, picked, target, after) {
  if (picked.has(target)) return items;
  const rest = items.filter(x => !picked.has(x)), at = rest.indexOf(target) + (after ? 1 : 0);
  return [...rest.slice(0, at), ...items.filter(x => picked.has(x)), ...rest.slice(at)];
}

export const chunk = (n, size) => Array.from({ length: Math.ceil(n / size) }, (_, i) => Array.from({ length: Math.min(size, n - i * size) }, (_, j) => i * size + j));

/** On-screen point (top-left origin, page shown upright) -> PDF point. */
export function toPdfPoint(box, rot, x, y) {
  const { x: X, y: Y, width: W, height: H } = box;
  return { 0: [X + x, Y + H - y], 90: [X + y, Y + x], 180: [X + W - x, Y + y], 270: [X + W - y, Y + H - x] }[rot];
}

export const LINE = 1.2, ASCENT = 0.93;

/** Draws marks and fills form fields. Marks use on-screen points at 100% zoom. */
export async function applyMarks(lib, fontkit, fontBytes, bytes, marks, fields = {}) {
  const { PDFDocument, PDFName, PDFString, rgb, degrees, BlendMode, LineCapStyle } = lib;
  const doc = await PDFDocument.load(bytes), pages = doc.getPages();
  let font;
  const getFont = async () => { if (!font) { doc.registerFontkit(fontkit); font = await doc.embedFont(fontBytes, { subset: true }); font.chars = new Set(font.getCharacterSet()); } return font; };
  const check = async s => {
    // ponytail: no text shaping or right-to-left layout in pdf-lib, so those scripts are refused rather than drawn wrong.
    if (/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(s)) throw new Error(T('Right-to-left text, such as Arabic or Hebrew, cannot be added yet.'));
    const f = await getFont(), bad = [...s].find(c => c !== '\n' && !f.chars.has(c.codePointAt(0)));
    if (bad) throw Object.assign(new Error(T('The character "{c}" is not supported in added text.')), { vars: { c: bad } });
    return f;
  };
  const images = new Map();
  for (const m of marks) {
    const page = pages[m.page], rot = ((page.getRotation().angle % 360) + 360) % 360, box = page.getCropBox();
    const at = (x, y) => { const [px, py] = toPdfPoint(box, rot, x, y); return { x: px, y: py }; };
    const color = m.color && rgb(...[1, 3, 5].map(i => parseInt(m.color.slice(i, i + 2), 16) / 255));
    const rect = (x, y, w, h, o) => page.drawRectangle({ ...at(x, y + h), width: w, height: h, rotate: degrees(rot), ...o });
    const line = (a, b, o = {}) => page.drawLine({ start: at(...a), end: at(...b), thickness: m.size, color, lineCap: LineCapStyle.Round, ...o });
    if (m.cover) rect(m.cover.x, m.cover.y, m.cover.w, m.cover.h, { color: rgb(1, 1, 1) });
    if (m.type === 'text' && m.text) {
      const f = await check(m.text);
      m.text.split('\n').forEach((s, i) => s && page.drawText(s, { ...at(m.x, m.y + m.size * (ASCENT + i * LINE)), size: m.size, font: f, color, rotate: degrees(rot) }));
    } else if (m.type === 'whiteout') rect(m.x, m.y, m.w, m.h, { color: rgb(1, 1, 1) });
    else if (m.type === 'highlight') rect(m.x, m.y, m.w, m.h, { color, opacity: 0.4, blendMode: BlendMode.Multiply });
    else if (m.type === 'rect') rect(m.x, m.y, m.w, m.h, { borderColor: color, borderWidth: m.size });
    else if (m.type === 'ellipse') page.drawEllipse({ ...at(m.x + m.w / 2, m.y + m.h / 2), xScale: (rot % 180 ? m.h : m.w) / 2, yScale: (rot % 180 ? m.w : m.h) / 2, borderColor: color, borderWidth: m.size });
    else if (m.type === 'image') {
      if (!images.has(m.src)) images.set(m.src, await doc.embedPng(m.src));
      page.drawImage(images.get(m.src), { ...at(m.x, m.y + m.h), width: m.w, height: m.h, rotate: degrees(rot) });
    } else if (m.type === 'link') {
      const a = at(m.x, m.y), b = at(m.x + m.w, m.y + m.h);
      page.node.addAnnot(doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Link', Border: [0, 0, 0], Rect: [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y)], A: { Type: 'Action', S: PDFName.of('URI'), URI: PDFString.of(new URL(m.href).href.replace(/[()\\]/g, escape)) } })));
    } else for (const path of strokes(m)) for (let i = 1; i < path.length; i++) line(path[i - 1], path[i]);
  }
  if (Object.keys(fields).length) {
    const form = doc.getForm();
    for (const [name, v] of Object.entries(fields)) {
      const fl = form.getField(name);
      if (fl instanceof lib.PDFTextField) { await check(v); fl.setText(v); fl.updateAppearances(await getFont()); }
      else if (fl instanceof lib.PDFCheckBox) v ? fl.check() : fl.uncheck();
      else if (fl instanceof lib.PDFRadioGroup) { const o = fl.getOptions(); fl.select(o.includes(v) ? v : o[+v]); }
      else if (fl instanceof lib.PDFDropdown || fl instanceof lib.PDFOptionList) { await check(v); fl.select(v); fl.updateAppearances(await getFont()); }
    }
  }
  return doc.save({ updateFieldAppearances: false });
}

/** Line-based marks as lists of points, so screen and PDF draw exactly the same shape. */
export function strokes(m) {
  const { x, y, w, h } = m;
  if (m.type === 'draw') return [m.points.map(([a, b]) => [x + a * w, y + b * h])];
  if (m.type === 'check') return [[[x, y + h * 0.55], [x + w * 0.35, y + h * 0.9], [x + w, y + h * 0.1]]];
  if (m.type === 'cross') return [[[x, y], [x + w, y + h]], [[x + w, y], [x, y + h]]];
  if (m.type === 'line' || m.type === 'arrow') {
    const a = [x + (m.flipX ? w : 0), y + (m.flipY ? h : 0)], b = [x + (m.flipX ? 0 : w), y + (m.flipY ? 0 : h)];
    if (m.type === 'line') return [[a, b]];
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 6 + m.size * 3, tip = s => [b[0] - L * Math.cos(d + s), b[1] - L * Math.sin(d + s)];
    return [[a, b], [tip(0.5), b, tip(-0.5)]];
  }
  return [];
}
