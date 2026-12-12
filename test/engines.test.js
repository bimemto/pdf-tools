// Runs every server tool through the real HTTP API. Needs the engines, so run it in the container (see README).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { server, LIMITS, hits } from '../server.js';
import { DICTS, OCR } from '../i18n.js';
import { TOOLS } from '../tools.js';
import { run } from '../engines.js';

const skip = !existsSync('/usr/bin/soffice') && 'conversion engines are not installed here';
const dir = mkdtempSync(join(tmpdir(), 'fixtures-')), at = n => join(dir, n), sh = (c, ...a) => execFileSync(c, a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, HOME: dir, QT_QPA_PLATFORM: 'offscreen', QTWEBENGINE_DISABLE_SANDBOX: '1' } });
let url;
async function post(slug, names, opts = {}, headers) {
  const d = new FormData(); for (const n of [names].flat()) d.append('files', new Blob([readFileSync(at(n))]), n);
  for (const [k, v] of Object.entries(opts)) d.append(k, v);
  const r = await fetch(`${url}/api/${slug}`, { method: 'POST', body: d, headers }), b = Buffer.from(await r.arrayBuffer());
  return { status: r.status, b, name: r.headers.get('content-disposition')?.split("''")[1], error: r.ok ? '' : JSON.parse(b).error };
}
const text = (b, ...a) => { writeFileSync(at('r.pdf'), b); return sh('pdftotext', ...a, 'r.pdf', '-'); };
const pages = b => { writeFileSync(at('r.pdf'), b); return +/Pages:\s+(\d+)/.exec(sh('pdfinfo', 'r.pdf'))[1]; };

before(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${server.address().port}`;
  LIMITS.job[0] = Infinity; // this suite sends far more than one visitor may
  if (skip) return;
  writeFileSync(at('a.txt'), 'Hello Xin chào\n'); writeFileSync(at('a.csv'), 'name,n\nHello,42\n');
  writeFileSync(at('a.html'), '<h1>Hello</h1><img src="file:///etc/passwd"><iframe src="file:///etc/passwd"></iframe>');
  writeFileSync(at('a.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80"><rect width="200" height="80" fill="#fff"/><text x="10" y="50" font-size="30">Hello</text></svg>');
  const lo = (to, f) => sh('soffice', '--headless', '--convert-to', to, f);
  for (const to of ['docx', 'doc', 'odt', 'rtf']) lo(to, 'a.txt');
  for (const to of ['xlsx', 'xls', 'ods']) lo(to, 'a.csv');
  lo('pdf', 'a.docx'); sh('pdfunite', 'a.pdf', 'a.pdf', 'a.pdf', 'three.pdf');
  sh('soffice', '--headless', '--infilter=impress_pdf_import', '--convert-to', 'pptx', 'a.pdf'); for (const to of ['ppt', 'odp']) lo(to, 'a.pptx');
  for (const to of ['epub', 'mobi', 'azw3']) sh('ebook-convert', 'a.txt', 'a.' + to);
  sh('pdftocairo', '-eps', 'a.pdf', 'a.eps'); sh('pdftoppm', '-r', '100', '-png', '-singlefile', 'a.pdf', 'a');
  for (const e of ['jpg', 'jpeg', 'webp', 'gif', 'bmp', 'tif', 'tiff', 'heic', 'avif']) sh('convert', 'a.png', 'a.' + e);
  sh('cp', 'a.jpg', 'a.jfif'); sh('c44', 'a.jpg', 'a.djvu');
  sh('ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc=s=320x240:d=1', '-f', 'lavfi', '-i', 'sine=d=1', '-pix_fmt', 'yuv420p', 'a.mp4');
  for (const e of ['mov', 'mkv', 'avi', 'webm', 'mp3', 'wav', 'm4a', 'flac', 'ogg']) sh('ffmpeg', '-v', 'error', '-i', 'a.mp4', ...(['mp3', 'wav', 'm4a', 'flac', 'ogg'].includes(e) ? ['-vn'] : []), 'a.' + e);
  sh('convert', '-size', '1600x1600', 'plasma:', '-quality', '98', 'photo.jpg'); sh('img2pdf', 'photo.jpg', '--imgsize', '300dpix300dpi', '-o', 'photo.pdf');
  sh('convert', '-size', '1200x400', 'xc:white', '-fill', 'black', '-pointsize', '90', '-annotate', '+80+220', 'INVOICE 42', 'scan.png'); sh('img2pdf', 'scan.png', '-o', 'scan.pdf');
  writeFileSync(at('bad.pdf'), 'just text'); writeFileSync(at('torn.pdf'), '%PDF-1.7\ngarbage');
});
after(() => server.close());

const MAGIC = { pdf: '%PDF', docx: 'PK', xlsx: 'PK', pptx: 'PK', epub: 'PK', zip: 'PK', png: '\x89PNG', jpg: '\xff\xd8', tiff: 'II*', eps: '%!PS', mkv: '\x1aE', webm: '\x1aE', avi: 'RIFF', wav: 'RIFF', webp: 'RIFF' };
for (const t of TOOLS.filter(t => t.op === 'convert')) for (const e of t.accept.filter(e => !['heif', 'htm', 'djv', 'oxps', 'm4v', 'oga'].includes(e)))
  test(`UC-107: ${t.slug} (.${e})`, { skip: skip || (e === 'xps' && 'no free XPS writer to make a sample') }, async () => {
    const r = await post(t.slug, 'a.' + e); assert.equal(r.status, 200, r.error);
    const out = r.name.split('.').pop(); if (MAGIC[out]) assert.ok(r.b.toString('latin1').startsWith(MAGIC[out]), `bad ${out}`);
    if (out === 'pdf' && !['image', 'jpg', 'png', 'webp', 'heic', 'avif', 'tiff', 'djvu'].includes(t.from)) assert.match(text(r.b), /Hello/);
    if (out === 'txt' || out === 'html') assert.match(r.b.toString(), /Hello/);
  });
test('UC-107 / AC-2: several images make one PDF', { skip }, async () => assert.equal(pages((await post('image-to-pdf', ['a.jpg', 'a.png'])).b), 2));
test('UC-107 / AC-3: several pages make a ZIP', { skip }, async () => { for (const s of ['jpg', 'png', 'webp', 'tiff', 'svg', 'eps']) { const r = await post('pdf-to-' + s, 'three.pdf'); writeFileSync(at('r.zip'), r.b); assert.equal(sh('python3', '-c', 'import zipfile;print(len(zipfile.ZipFile("r.zip").namelist()))').trim(), '3', s); } });
test('UC-107 / AC-5: unreadable files', { skip }, async () => { for (const f of ['bad.pdf', 'torn.pdf']) assert.equal((await post('pdf-to-word', f)).status, 422); });
test('UC-107 / AC-6: wrong type names the accepted ones', { skip }, async () => { const r = await post('word-to-pdf', 'a.png'); assert.equal(r.status, 415); assert.match(r.error, /docx/); });
test('UC-107 / AC-8: missing engine', async () => assert.rejects(run('no-such-engine', [], dir), e => e.status === 503 && /unavailable/.test(e.message)));
test('UC-107: local files in HTML stay private', { skip }, async () => assert.doesNotMatch(text((await post('html-to-pdf', 'a.html')).b), /root:/));
test('UC-105 / AC-1 and AC-2: compress', { skip }, async () => {
  const r = await post('compress-pdf', 'photo.pdf', { level: 'high' }); assert.equal(r.status, 200, r.error); assert.ok(r.b.length < readFileSync(at('photo.pdf')).length);
  for (const [s, f] of [['compress-pdf', 'a.pdf'], ['compress-images', 'photo.jpg'], ['compress-images', 'a.png'], ['compress-video', 'a.mp4']]) { const x = await post(s, f, { level: 'high' }); assert.equal(x.status, 200, x.error); assert.ok(x.b.length <= readFileSync(at(f)).length, f); }
});
test('UC-106: protect and unlock', { skip }, async () => {
  const p = await post('password-protect-pdf', 'a.pdf', { password: 's3cret', password2: 's3cret' }); assert.equal(p.status, 200, p.error); writeFileSync(at('locked.pdf'), p.b);
  assert.throws(() => text(p.b)); assert.match(text(p.b, '-upw', 's3cret'), /Hello/); // AC-1
  assert.match(text((await post('unlock-pdf', 'locked.pdf', { password: 's3cret' })).b), /Hello/); // AC-2
  assert.equal((await post('unlock-pdf', 'locked.pdf', { password: 'nope' })).status, 403); // AC-5
  assert.equal((await post('password-protect-pdf', 'a.pdf', { password: 'a', password2: 'b' })).status, 400); // AC-6
});
test('UC-108: OCR', { skip }, async () => {
  const r = await post('pdf-ocr', 'scan.pdf', { lang: 'eng' }); assert.equal(r.status, 200, r.error); assert.match(text(r.b), /INVOICE 42/);
  assert.match((await post('pdf-ocr', 'scan.pdf', { lang: 'eng', output: 'txt' })).b.toString(), /INVOICE 42/);
  assert.match((await post('image-to-text', 'scan.png', { lang: 'vie' })).b.toString(), /INVOICE 42/);
  assert.equal((await post('pdf-ocr', 'scan.pdf', { lang: 'xxx' })).status, 400);
  // UC-131: a non-Latin alphabet, and every one of the 25 language models is installed.
  sh('convert', '-size', '1400x300', 'xc:white', '-font', 'DejaVu-Sans', '-fill', 'black', '-pointsize', '90', '-annotate', '+60+190', 'ΚΑΛΗΜΕΡΑ ΚΟΣΜΕ', 'greek.png');
  assert.match((await post('image-to-text', 'greek.png', { lang: 'ell' })).b.toString(), /ΚΑΛΗΜΕΡΑ/);
  const have = sh('tesseract', '--list-langs'); for (const code of OCR) assert.ok(have.includes(code), code);
});
test('UC-109 / AC-6: no AI key', { skip: skip || (process.env.THOTHAN_API_KEY && 'a key is set') }, async () => { const r = await post('pdf-summarizer', 'a.pdf'); assert.equal(r.status, 503); assert.match(r.error, /key/); });
test('UC-109 / AC-7 and AC-8: no consent, or a scan without text, is refused before anything is sent', { skip }, async () => {
  const old = process.env.THOTHAN_API_KEY; process.env.THOTHAN_API_KEY = 'not-a-real-key';
  try {
    const no = await post('pdf-summarizer', 'a.pdf'); assert.equal(no.status, 400); assert.match(no.error, /agree/); // UC-109 / AC-8: no consent, nothing sent
    const r = await post('pdf-summarizer', 'scan.pdf', { consent: 'on' }); assert.equal(r.status, 422); assert.match(r.error, /OCR/); } finally { if (old) process.env.THOTHAN_API_KEY = old; else delete process.env.THOTHAN_API_KEY; }
});
const live = !process.env.THOTHAN_API_KEY && 'set THOTHAN_API_KEY to test against the AI service';
test('UC-109 / AC-1 to AC-3: summary, question, translation, reply language (live AI service)', { skip: skip || live, timeout: 600000 }, async () => {
  writeFileSync(at('inv.txt'), 'Invoice 42\nFrom: Green Leaf Ltd\nTo: Blue River Co\nAmount due: 1250 USD\nDue date: 30 June 2026\nLate payment adds a 2% fee.\n'); sh('soffice', '--headless', '--convert-to', 'pdf', 'inv.txt');
  const answer = async (...a) => { const r = await post(...a); assert.equal(r.status, 200, r.error); const t = JSON.parse(r.b).text; console.log(`# ${a[0]} ${JSON.stringify(a[2] || {})}: ${t.replace(/\s+/g, ' ').slice(0, 160)}`); return t; };
  assert.match(await answer('pdf-summarizer', 'inv.pdf', { consent: 'on' }), /42|1[,.\s]?250/);
  assert.match(await answer('pdf-summarizer', 'inv.pdf', { consent: 'on', question: 'What is the amount due?' }), /1[,.\s]?250/);
  assert.match(await answer('translate-pdf', 'inv.pdf', { consent: 'on', language: 'Tiếng Việt' }), /[ạảãáàâăđêôơưế]/);
  assert.match(await answer('pdf-summarizer', 'inv.pdf', { consent: 'on' }, { 'x-lang': 'de' }), /Rechnung/);
});
test('UC-107 / AC-7: a job over the time limit is stopped', () => {
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', `import { run } from ${JSON.stringify(new URL('../engines.js', import.meta.url).href)}; run('sleep', ['20'], '/tmp').catch(e => console.log(e.status, e.message))`], { encoding: 'utf8', env: { ...process.env, JOB_TIMEOUT_MS: '200' }, timeout: 10000 });
  assert.match(out, /^504 .*stopped/);
});
test('requests from other sites are refused', { skip }, async () => assert.equal((await post('compress-pdf', 'a.pdf', {}, { origin: 'https://evil.test' })).status, 403));
test('UC-130 / AC-7: unknown page', async () => { const r = await fetch(url + '/nope'); assert.equal(r.status, 404); assert.match(await r.text(), /merge-pdf/); });
test('UC-107 / AC-9: no files are kept', { skip }, () => assert.deepEqual(readdirSync(tmpdir()).filter(n => n.startsWith('paperkit-')), []));

const raw = (slug, headers = {}) => { const d = new FormData(); d.append('files', new Blob(['hello']), 'note.txt'); return fetch(`${url}/api/${slug}`, { method: 'POST', body: d, headers }).then(async r => ({ status: r.status, error: (await r.json()).error })); };
test('UC-131 / AC-5: errors in the visitor\'s language', async () => {
  const r = await raw('compress-pdf', { 'x-lang': 'vi' });
  assert.equal(r.status, 415); assert.equal(r.error, (DICTS.vi['"{name}" is not accepted here. Use: {list}.'] || '').replace('{name}', 'note.txt').replace('{list}', 'pdf'));
  assert.match((await raw('compress-pdf')).error, /is not accepted here/);
});
test('UC-110 / AC-1 to AC-4: limits per visitor and uploads in progress', async () => {
  const saved = structuredClone(LIMITS), key = process.env.THOTHAN_API_KEY;
  try {
    hits.clear(); LIMITS.job[0] = 2;
    assert.equal((await raw('compress-pdf')).status, 415); assert.equal((await raw('compress-pdf')).status, 415);
    const r = await raw('compress-pdf'); assert.equal(r.status, 429); assert.match(r.error, /Try again in 10 minutes/);
    hits.clear(); LIMITS.job[0] = Infinity; LIMITS.ai[0] = 1; process.env.THOTHAN_API_KEY = 'not-used';
    const me = { 'x-client': 'browser-aaaa' };
    assert.equal((await raw('pdf-summarizer', me)).status, 415); assert.equal((await raw('pdf-summarizer', me)).status, 415); // AC-4: refused requests are given back
    LIMITS.ai[0] = 0; const day = await raw('pdf-summarizer', me); assert.equal(day.status, 429); assert.match(day.error, /free AI requests.*24 hours/); // refused before anything could reach the AI provider
    LIMITS.ai[0] = 5; LIMITS.aiIp[0] = 0; assert.equal((await raw('pdf-summarizer', { 'x-client': 'browser-bbbb' })).status, 429); // per-connection cap
    LIMITS.uploads = 0; assert.equal((await raw('compress-pdf')).status, 503);
  } finally { Object.assign(LIMITS, saved); hits.clear(); if (key === undefined) delete process.env.THOTHAN_API_KEY; else process.env.THOTHAN_API_KEY = key; }
});
