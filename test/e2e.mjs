// Browser walkthrough of the client-side tools. Start the app first, then: npm run e2e
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
import * as lib from 'pdf-lib';
import { unzipSync } from 'fflate';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const URL_ = process.env.APP_URL || 'http://localhost:3456', shots = process.env.SHOTS;
const dir = mkdtempSync(join(tmpdir(), 'e2e-')), at = n => join(dir, n), dl = at('dl');
const make = async (n, name, form) => { const d = await lib.PDFDocument.create(); for (let i = 1; i <= n; i++) d.addPage([400 + i, 600]).drawText('Sample page ' + i, { x: 60, y: 500, size: 20 }); if (form) { const f = d.getForm(); f.createTextField('who').addToPage(d.getPage(0), { x: 60, y: 300, width: 200, height: 24 }); f.createCheckBox('ok').addToPage(d.getPage(0), { x: 60, y: 250, width: 18, height: 18 }); } writeFileSync(at(name), await d.save()); };
await make(3, 'a.pdf', true); await make(2, 'b.pdf'); writeFileSync(at('bad.pdf'), 'text');
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', defaultViewport: { width: 1300, height: 1100 } });
const p = await b.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('dialog', d => d.accept());
p.on('console', m => m.type() === 'error' && errors.push(m.text()));
await (await b.target().createCDPSession()).send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });
const wait = (f, ...a) => p.waitForFunction(f, { timeout: 20000, polling: 100 }, ...a), status = () => p.$eval('#status', n => n.textContent);
const open = async (slug, ...files) => { await p.goto(`${URL_}/${slug}`); await (await p.$('input[type=file]')).uploadFile(...files.map(at)); };
const click = t => p.evaluate(t => { const e = [...document.querySelectorAll('button')].find(e => (e.getAttribute('aria-label') || e.textContent) === t); if (!e) throw new Error('no button ' + t); e.click(); }, t);
const got = async fn => { rmSync(dl, { recursive: true, force: true }); await fn(); for (let i = 0; i < 150; i++) { const f = existsSync(dl) && readdirSync(dl).find(n => !n.endsWith('.crdownload')); if (f) { await new Promise(r => setTimeout(r, 200)); return readFileSync(join(dl, f)); } await new Promise(r => setTimeout(r, 100)); } throw new Error('no download: ' + await status()); };
const texts = async buf => { const d = await getDocument({ data: new Uint8Array(buf), verbosity: 0 }).promise, o = []; for (let i = 1; i <= d.numPages; i++) o.push((await (await d.getPage(i)).getTextContent()).items.map(t => t.str).join(' ')); return o; };
const order = async buf => (await texts(buf)).map(t => +/page (\d)/.exec(t)?.[1]);
const sheet = async (i = 0) => { const s = (await p.$$('.sheet'))[i], r = await s.boundingBox(); return (x, y) => [r.x + x * r.width, r.y + y * r.height]; };
const shot = n => shots && p.screenshot({ path: join(shots, n + '.png') });
const step = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { process.exitCode = 1; console.log('FAIL', name, '\n    ', e.message, '\n    ', errors.splice(0).join(' | ')); await shot('fail-' + name.replace(/\W+/g, '_').slice(0, 40)); } };
const editor = async (slug = 'edit-pdf', f = 'a.pdf') => { await open(slug, f); await p.waitForSelector('.sheet > canvas', { timeout: 20000 }); };

await step('UC-100 / AC-1, AC-4: add text, undo, redo', async () => {
  await editor(); await click('Add text'); const pt = await sheet(); await p.mouse.click(...pt(0.3, 0.3)); await p.keyboard.type('Hello Xin chào'); await p.keyboard.press('Escape');
  await p.waitForSelector('.mark.text:not(.typing)'); await click('Undo'); assert.equal(await p.$('.mark'), null); await click('Redo'); assert.ok(await p.$('.mark.text')); await shot('editor');
  assert.match((await texts(await got(() => click('Download'))))[0], /Hello Xin chào/);
});
await step('UC-100 / AC-2: replace existing text', async () => {
  await editor(); await click('Edit text'); const pt = await sheet(); await p.mouse.click(...pt(0.25, 1 - 505 / 600)); await p.waitForSelector('.typing');
  assert.equal(await p.$eval('.typing', n => n.textContent), 'Sample page 1'); await p.keyboard.type('Changed'); await p.keyboard.press('Escape'); await p.waitForSelector('.cover'); await shot('replace');
  assert.match((await texts(await got(() => click('Download'))))[0], /Changed/);
});
await step('UC-100 / AC-3: fill a form', async () => {
  await editor('fill-pdf'); await p.type('input.field:not([type=checkbox])', 'Ann'); await p.click('input.field[type=checkbox]');
  const f = (await lib.PDFDocument.load(await got(() => click('Download')))).getForm(); assert.equal(f.getTextField('who').getText(), 'Ann'); assert.ok(f.getCheckBox('ok').isChecked());
});
await step('UC-100: shapes, highlight, drawing, link and whiteout', async () => {
  await editor(); let y = 0.3;
  for (const t of ['Highlight', 'Draw', 'Line', 'Arrow', 'Box', 'Ellipse', 'Whiteout', 'Link']) { await click(t); const pt = await sheet(); await p.mouse.move(...pt(0.3, y)); await p.mouse.down(); await p.mouse.move(...pt(0.5, y + 0.03), { steps: 4 }); await p.mouse.up(); if (t === 'Link') { await p.waitForSelector('dialog input'); await p.type('dialog input', 'example.com'); await p.keyboard.press('Enter'); await wait(() => document.querySelector('.mark.link')); } y += 0.05; }
  for (const t of ['Check', 'Cross']) { await click(t); await p.mouse.click(...(await sheet())(0.7, y -= 0.1)); }
  assert.equal((await p.$$('.mark')).length, 10); await shot('marks');
  const d = await lib.PDFDocument.load(await got(() => click('Download'))); assert.ok(d.getPage(0).node.Annots().size() >= 3);
});
await step('UC-101 / AC-1, AC-4: draw a signature, refuse an empty one', async () => {
  await editor('sign-pdf'); const pad = await p.waitForSelector('.pad'); await click('Add'); assert.match(await p.$eval('[role=alert]', n => n.textContent), /empty/);
  const r = await pad.boundingBox(); await p.mouse.move(r.x + 40, r.y + 40); await p.mouse.down(); await p.mouse.move(r.x + 200, r.y + 90, { steps: 5 }); await p.mouse.up(); await shot('sign'); await click('Add');
  await wait(() => !document.querySelector('dialog')); await p.mouse.click(...(await sheet())(0.5, 0.6)); await p.waitForSelector('.mark.image');
  assert.ok((await got(() => click('Download'))).includes('/Image'));
});
await step('UC-101 / AC-3: upload a signature', async () => {
  await editor('sign-pdf'); await p.waitForSelector('dialog .pad'); const [c] = await Promise.all([p.waitForFileChooser(), click('Upload picture')]); await c.accept([new URL('../public/og.png', import.meta.url).pathname]);
  await wait(() => !document.querySelector('dialog')); await p.mouse.click(...(await sheet())(0.5, 0.6)); await p.waitForSelector('.mark.image');
});
await step('UC-100 / AC-5: print opens the edited PDF', async () => {
  await editor(); await click('Check'); await p.mouse.click(...(await sheet())(0.7, 0.2)); await p.waitForSelector('.mark.check');
  const before = (await b.pages()).length;
  await (await p.evaluateHandle(() => [...document.querySelectorAll('button')].find(x => x.textContent === 'Print'))).click(); await wait(() => /opens in a new tab/.test(document.querySelector('#status').textContent)); assert.equal((await b.pages()).length, before + 1); await (await b.pages()).at(-1).close(); await p.bringToFront();
});
await step('UC-101 / AC-2: type a signature', async () => { await editor('sign-pdf'); await p.waitForSelector('dialog .pad'); await p.type('dialog input', 'Ann Lee'); await click('Add'); await wait(() => !document.querySelector('dialog')); await p.mouse.click(...(await sheet())(0.5, 0.6)); await p.waitForSelector('.mark.image'); });
await step('UC-100: create from blank, add a page', async () => { await p.goto(URL_ + '/create-pdf'); await p.click('#blank'); await p.waitForSelector('.sheet > canvas'); await click('Add page'); await wait(() => document.querySelectorAll('.sheet').length === 2); assert.equal((await texts(await got(() => click('Download')))).length, 2); });
await step('UC-102: reorder, rotate, delete, keep the last page', async () => {
  await open('organize-pdf', 'a.pdf'); await wait(() => document.querySelectorAll('.pages li').length === 3); await click('Move page 3 earlier'); await click('Rotate page 1 right'); await click('Delete page 3'); await new Promise(r => setTimeout(r, 600)); await shot('organize');
  const buf = await got(() => click('Download PDF')); assert.deepEqual(await order(buf), [1, 3]); assert.equal((await lib.PDFDocument.load(buf)).getPage(0).getRotation().angle, 90);
  await click('Delete page 1'); await click('Delete page 1'); assert.match(await status(), /at least one page/);
});
const tiles = () => p.$$('.pages li'), tile = async i => (await tiles())[i];
await step('UC-103: merge, drag pages between files, delete with the keyboard', async () => {
  await open('merge-pdf', 'b.pdf'); await wait(() => document.querySelectorAll('.pages li').length === 2); assert.ok(await p.$eval('button[type=submit]', n => n.disabled)); // AC-6
  await (await p.$('input[type=file]')).uploadFile(at('a.pdf')); await wait(() => document.querySelectorAll('.pages li').length === 5 && !document.querySelector('button[type=submit]').disabled);
  assert.deepEqual(await order(await got(() => click('Merge'))), [1, 2, 1, 2, 3]);
  await (await tile(4)).click(); await p.setDragInterception(true);
  const c = async i => { const r = await (await tile(i)).boundingBox(); return { x: r.x + r.width * 0.3, y: r.y + r.height / 2 }; }, target = await c(0), data = await p.mouse.drag(await c(4), target);
  await p.mouse.dragEnter(target, data); await p.mouse.dragOver(target, data); // pages make room before the drop
  await wait(() => document.querySelector('.pages li small').textContent === 'a.pdf' && document.querySelectorAll('.pages li.lifted').length === 1); await shot('merge-dragging');
  await p.mouse.drop(target, data); await p.mouse.up(); await p.setDragInterception(false);
  await wait(() => document.querySelector('.pages li small').textContent === 'a.pdf'); await (await tile(1)).click(); await shot('merge-grid'); // a.pdf page 3, dropped on the left half of the first page await wait(() => document.querySelectorAll('.pages li')[0].querySelector('small').textContent === 'a.pdf'); await shot('merge-grid');
  assert.deepEqual(await order(await got(() => click('Merge'))), [3, 1, 2, 1, 2]);
  await (await tile(1)).click(); await p.keyboard.down('Shift'); await (await tile(3)).click(); await p.keyboard.up('Shift'); assert.equal((await p.$$('.pages li[aria-selected=true]')).length, 3);
  await (await tile(1)).click(); await p.keyboard.down('Meta'); await (await tile(3)).click(); await p.keyboard.up('Meta'); // pages are now a3 b1 b2 a1 a2: select b1, then ⌘-add a1
  await p.keyboard.press('Delete'); await wait(() => document.querySelectorAll('.pages li').length === 3);
  assert.deepEqual(await order(await got(() => click('Merge'))), [3, 2, 2]);
  await click('Sort files by name'); assert.equal(await p.$eval('.pages li small', n => n.textContent), 'a.pdf');
});
await step('UC-104: split shows the parts, pages can be removed first; extract', async () => {
  await open('split-pdf', 'a.pdf'); await wait(() => document.querySelectorAll('.pages li').length === 3);
  await p.$eval('[name=every]', n => { n.value = 2; n.dispatchEvent(new Event('input')); }); await wait(() => document.querySelectorAll('.pages .part').length === 2); await shot('split-grid');
  const z = unzipSync(new Uint8Array(await got(() => click('Split')))); assert.equal(Object.keys(z).length, 2);
  await (await tile(1)).click(); await p.keyboard.press('Delete'); await p.$eval('[name=every]', n => { n.value = 1; n.dispatchEvent(new Event('input')); });
  const parts = unzipSync(new Uint8Array(await got(() => click('Split')))); assert.deepEqual(await Promise.all(Object.values(parts).map(order)), [[1], [3]]);
  await open('extract-pdf-pages', 'a.pdf'); await wait(() => !document.querySelector('button[type=submit]').disabled); await p.type('[name=pages]', '9'); await click('Extract'); await wait(() => /1-3/.test(document.querySelector('#status').textContent));
  await p.$eval('[name=pages]', n => { n.value = '1,3'; }); assert.deepEqual(await order(await got(() => click('Extract'))), [1, 3]);
});
errors.length = 0;
await step('UC-105: compress shows both sizes or says it cannot shrink', async () => { await open('compress-pdf', 'a.pdf'); await wait(() => !document.querySelector('button[type=submit]').disabled); await got(() => click('Compress')); assert.match(await status(), /smaller|already as small/); });
await step('UC-100 / AC-8: locked PDF', async () => {
  await open('password-protect-pdf', 'a.pdf'); await p.type('[name=password]', 's3cret'); await p.type('[name=password2]', 's3cret'); writeFileSync(at('locked.pdf'), await got(() => click('Protect')));
  await open('edit-pdf', 'locked.pdf'); await p.waitForSelector('dialog input'); await p.type('dialog input', 'nope'); await p.keyboard.press('Enter'); await wait(() => /wrong/.test(document.querySelector('dialog')?.textContent)); await p.type('dialog input', 's3cret'); await p.keyboard.press('Enter'); await p.waitForSelector('.sheet > canvas');
});
await step('E1, E2: too large and unreadable files', async () => {
  await open('edit-pdf', 'bad.pdf'); await wait(() => /cannot be read/.test(document.querySelector('#status').textContent));
  writeFileSync(at('big.pdf'), Buffer.alloc(101 * 1024 * 1024)); await open('merge-pdf', 'big.pdf'); await wait(() => /100 MB/.test(document.querySelector('#status').textContent));
});
await step('UC-131: a page in Vietnamese, messages included, and the language switch', async () => {
  const vi = JSON.parse(readFileSync(new URL('../i18n/vi.json', import.meta.url), 'utf8'));
  await open('vi/edit-pdf', 'bad.pdf'); assert.equal(await p.$eval('h1', n => n.textContent), vi['Edit PDF']);
  await wait(m => document.querySelector('#status').textContent === m, vi['"{name}" cannot be read. It may be damaged or not a PDF.'].replace('{name}', 'bad.pdf'));
  await p.click('footer .langs a[hreflang=de]'); await p.waitForFunction(() => location.pathname === '/de/edit-pdf');
});
await step('UC-131 / AC-2: Arabic is right to left, the editor page stays usable', async () => {
  await editor('ar/edit-pdf'); assert.equal(await p.evaluate(() => getComputedStyle(document.body).direction), 'rtl'); assert.equal(await p.$eval('.stage', n => getComputedStyle(n).direction), 'ltr'); await shot('arabic');
});
for (const [n, u] of [['home', '/'], ['tool', '/jpg-to-pdf']]) { await p.goto(URL_ + u); await shot(n); }
await p.setViewport({ width: 375, height: 800 }); await p.goto(URL_ + '/merge-pdf'); await shot('mobile'); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 375), 'page scrolls sideways on a phone');
await b.close(); rmSync(dir, { recursive: true, force: true });
