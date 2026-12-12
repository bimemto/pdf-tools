import http from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdtemp, rm, writeFile, stat, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, basename } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { bySlug, MAX } from './tools.js';
import { process_, aiReady, UserError } from './engines.js';
import { buildSite } from './pages.js';
import { LANGS, tr } from './i18n.js';

const PORT = process.env.PORT || 3000, HOST = process.env.HOST || '127.0.0.1';
const SITE = (process.env.SITE_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const root = p => fileURLToPath(new URL(p, import.meta.url));
const pages = buildSite(SITE, (await stat(root('tools.js'))).mtime.toISOString().slice(0, 10), { source: process.env.SOURCE_URL, contact: process.env.CONTACT_EMAIL });
const TYPES = { pdf: 'application/pdf', zip: 'application/zip', txt: 'text/plain; charset=utf-8', png: 'image/png', jpg: 'image/jpeg' };
const STATIC = {
  '/app.js': ['public/app.js', 'text/javascript'], '/core.js': ['public/core.js', 'text/javascript'], '/editor.js': ['public/editor.js', 'text/javascript'],
  '/style.css': ['public/style.css', 'text/css'], '/icon.svg': ['public/icon.svg', 'image/svg+xml'], '/og.png': ['public/og.png', 'image/png'],
  '/vendor/pdf-lib.js': ['node_modules/pdf-lib/dist/pdf-lib.esm.min.js', 'text/javascript'],
  '/vendor/fontkit.js': ['node_modules/@pdf-lib/fontkit/dist/fontkit.umd.min.js', 'text/javascript'],
  '/vendor/fflate.js': ['node_modules/fflate/esm/browser.js', 'text/javascript'],
  '/vendor/pdf.js': ['node_modules/pdfjs-dist/build/pdf.min.mjs', 'text/javascript'],
  '/vendor/pdf.worker.js': ['node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'text/javascript'],
  '/vendor/font.ttf': ['node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf', 'font/ttf'],
};
// pdf.js fetches these by name for CJK text, missing standard fonts and JPEG 2000 images.
const PDFJS_DATA = /^\/vendor\/(cmaps|standard_fonts|wasm|iccs)\/([\w.-]+)$/;
const HEAD = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

// ponytail: in-process queue of 2 jobs and uploads held in memory, capped by MAX_UPLOADS; use a job queue and streaming uploads past one server.
let busy = 0, uploads = 0; const waiting = [];
const slot = async () => { if (busy >= 2) await new Promise(r => waiting.push(r)); else busy++; };
const free = () => { const next = waiting.shift(); if (next) next(); else busy--; };

// Per-visitor limits: JOBS_PER_10_MIN for every tool; for the AI tools, which spend the owner's credit, AI_PER_DAY free uses
// per browser and AI_PER_IP_DAY per connection (mobile carriers put many phones behind one address, so that cap is higher).
// ponytail: in-memory counters, reset on restart and per process; anyone clearing site data gets a new browser quota. Move to
// a store and accounts when AI becomes paid.
const DAY = 864e5;
export const hits = new Map(), LIMITS = { job: [Number(process.env.JOBS_PER_10_MIN) || 30, 6e5], ai: [Number(process.env.AI_PER_DAY) || 5, DAY], aiIp: [Number(process.env.AI_PER_IP_DAY) || 30, DAY], uploads: Number(process.env.MAX_UPLOADS) || 6 };
/** Counts one use. Returns { left, undo }; undo gives the use back when the job fails. */
function limit(kind, who) {
  const [max, ms] = LIMITS[kind], key = kind + ' ' + who, now = Date.now(), recent = (hits.get(key) || []).filter(t => now - t < ms);
  if (recent.length >= max) {
    const wait = recent.length ? recent[0] + ms - now : ms;
    if (kind === 'job') throw new UserError(429, 'Too many requests from your connection. Try again in {min} minutes.', { min: Math.ceil(wait / 6e4) });
    throw new UserError(429, 'You have used today\'s free AI requests. Try again in {h} hours.', { h: Math.ceil(wait / 36e5) });
  }
  recent.push(now); hits.set(key, recent);
  return { left: max - recent.length, undo: () => { const i = recent.indexOf(now); if (i >= 0) recent.splice(i, 1); } };
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.length || now - v.at(-1) > DAY) hits.delete(k); }, 6e5).unref();
// Behind a reverse proxy (TRUST_PROXY=1) the visitor is the last address the proxy appended.
const ipOf = req => process.env.TRUST_PROXY ? (req.headers['x-forwarded-for'] || '').split(',').at(-1).trim() || req.socket.remoteAddress : req.socket.remoteAddress;

async function api(req, res, tool, lang) {
  // Browsers send Origin on cross-site posts: other sites must not be able to spend this server's CPU or AI credit.
  if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) throw new UserError(403, 'Requests from other sites are not allowed.');
  const size = Number(req.headers['content-length']);
  if (!size) throw new UserError(411, 'Choose a file first.');
  if (size > MAX * (tool.multiple ? 4 : 1) + 1e6) { res.setHeader('Connection', 'close'); throw new UserError(413, 'This upload is over the 100 MB limit.'); }
  if (tool.op === 'ai' && !aiReady()) throw new UserError(503, 'PaperKit AI is not set up on this server. Nothing was sent.');
  if (uploads >= LIMITS.uploads) throw new UserError(503, 'The server is busy. Try again in a minute.');
  const ip = ipOf(req), browser = /^[\w-]{8,64}$/.test(req.headers['x-client'] || '') ? req.headers['x-client'] : ip;
  limit('job', ip);
  const uses = [];
  try {
    if (tool.op === 'ai') { uses.push(limit('aiIp', ip)); uses.push(limit('ai', browser)); }
    uploads++;
    try { return await job(req, res, tool, lang, uses[1]?.left); } finally { uploads--; }
  } catch (e) { uses.forEach(u => u.undo()); throw e; } // a refused or failed request does not use up the day's quota
}

async function job(req, res, tool, lang, left) {
  let form;
  try { form = await new Request('http://x', { method: 'POST', headers: { 'content-type': req.headers['content-type'] || '' }, body: Readable.toWeb(req), duplex: 'half' }).formData(); }
  catch { throw new UserError(400, 'The upload could not be read. Try again.'); }
  const files = form.getAll('files').filter(f => typeof f !== 'string' && f.size);
  if (!files.length) throw new UserError(400, 'Choose a file first.');
  if (files.length > (tool.multiple ? 200 : 1)) throw new UserError(400, 'Too many files for this tool.');
  await slot();
  const dir = await mkdtemp(join(tmpdir(), 'paperkit-'));
  try {
    const paths = [];
    for (const [i, f] of files.entries()) {
      const e = extname(f.name).slice(1).toLowerCase();
      if (!tool.accept.includes(e)) throw new UserError(415, '"{name}" is not accepted here. Use: {list}.', { name: f.name, list: tool.accept.join(', ') });
      if (f.size > MAX) throw new UserError(413, '"{name}" is over the 100 MB limit.', { name: f.name });
      const bytes = Buffer.from(await f.arrayBuffer());
      if (e === 'pdf' && !bytes.subarray(0, 1024).includes('%PDF-')) throw new UserError(422, '"{name}" cannot be read as a PDF.', { name: f.name });
      const p = join(dir, `in${i}.${e}`); // never use the visitor's file name on disk
      await writeFile(p, bytes); paths.push(p);
    }
    const opts = { ...Object.fromEntries([...form].filter(([, v]) => typeof v === 'string')), ui: lang };
    const r = await process_(tool, paths, opts, dir);
    if (r.text !== undefined) { res.writeHead(200, { ...HEAD, 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ...r, left })); }
    const st = await stat(r.path).catch(() => null);
    if (!st?.size) throw new UserError(422, 'This file could not be converted. It may be damaged or password-protected.');
    const e = extname(r.path).slice(1), name = basename(files[0].name, extname(files[0].name)) + '.' + e;
    res.writeHead(200, { ...HEAD, 'Content-Type': TYPES[e] || 'application/octet-stream', 'Content-Length': st.size, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))}` });
    await pipeline(createReadStream(r.path), res);
  } finally { free(); await rm(dir, { recursive: true, force: true }); }
}

export const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x'), sent = req.headers['x-lang'];
  const lang = LANGS[sent] ? sent : LANGS[pathname.split('/')[1]] ? pathname.split('/')[1] : 'en';
  try {
    if (req.method === 'POST' && pathname.startsWith('/api/')) {
      const tool = bySlug.get(pathname.slice(5));
      if (tool?.kind !== 'server') throw new UserError(404, 'Unknown tool.');
      return await api(req, res, tool, lang);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new UserError(405, 'Method not allowed.');
    const send = (status, type, body, cache) => { res.writeHead(status, { ...HEAD, 'Content-Type': type, 'Cache-Control': cache }); res.end(req.method === 'HEAD' ? undefined : body); };
    const data = PDFJS_DATA.exec(pathname), file = STATIC[pathname] || (data && [`node_modules/pdfjs-dist/${data[1]}/${data[2]}`, data[2].endsWith('.wasm') ? 'application/wasm' : data[2].endsWith('.js') ? 'text/javascript' : 'application/octet-stream']);
    if (file) { const body = await readFile(root(file[0])).catch(() => null); if (body) return send(200, file[1], body, pathname.startsWith('/vendor/') ? 'public, max-age=86400' : 'no-cache'); }
    if (pathname.length > 1 && pathname.endsWith('/')) { res.writeHead(301, { Location: '/' + pathname.replace(/^\/+|\/+$/g, '') }); return res.end(); }
    const page = pages.get(pathname) || pages.get('404:' + lang);
    send(page.status || 200, page.type, page.body, 'no-cache');
  } catch (e) {
    if (!(e instanceof UserError) || e.detail) console.error(e.detail || e);
    if (res.headersSent) return res.destroy();
    const status = e instanceof UserError ? e.status : 500;
    res.writeHead(status, { ...HEAD, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: tr(lang)(e instanceof UserError ? e.message : 'Something went wrong on the server.', e.vars) }));
  }
});
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(PORT, HOST, () => console.log(`PaperKit: ${SITE}`));
