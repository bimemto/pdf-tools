import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as lib from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { applyMarks, assemble, chunk, parsePages, toPdfPoint } from '../public/core.js';

const font = readFileSync(new URL('../node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf', import.meta.url));
// Page widths 101, 102, ... identify pages after reordering.
const make = async n => { const d = await lib.PDFDocument.create(); for (let i = 1; i <= n; i++) d.addPage([100 + i, 842]).drawText('p' + i, { x: 10, y: 700 }); return lib.PDFDocument.load(await d.save()); };
const widths = async b => (await lib.PDFDocument.load(b)).getPages().map(p => p.getWidth() - 100);
const all = doc => doc.getPageIndices().map(index => ({ doc, index }));

test('UC-102 / AC-1: reorder', async () => { const a = all(await make(3)); assert.deepEqual(await widths(await assemble(lib, [a[2], a[0], a[1]])), [3, 1, 2]); });
test('UC-102 / AC-2: rotate', async () => { const a = all(await make(3)); a[0].rotate = 90; assert.deepEqual((await lib.PDFDocument.load(await assemble(lib, a))).getPages().map(p => p.getRotation().angle), [90, 0, 0]); });
test('UC-102 / AC-3: delete', async () => { const a = all(await make(3)); assert.deepEqual(await widths(await assemble(lib, [a[0], a[2]])), [1, 3]); });
test('UC-102 / AC-4: crop, also on a rotated page', async () => {
  const d = await lib.PDFDocument.create(); d.addPage([595, 842]); const doc = await lib.PDFDocument.load(await d.save());
  const box = async (it, trim) => (await lib.PDFDocument.load(await assemble(lib, [it], trim))).getPage(0).getCropBox();
  assert.deepEqual(await box({ doc, index: 0 }, [50, 50, 50, 50]), { x: 50, y: 50, width: 495, height: 742 });
  assert.deepEqual(await box({ doc, index: 0, rotate: 90 }, [50, 0, 0, 0]), { x: 50, y: 0, width: 545, height: 842 }); // visible top is the original left edge
  await assert.rejects(box({ doc, index: 0 }, [500, 0, 500, 0]), /larger than the page/);
});
test('UC-103 / AC-1: merge in order', async () => { assert.deepEqual(await widths(await assemble(lib, [...all(await make(2)), ...all(await make(3))])), [1, 2, 1, 2, 3]); });
test('UC-104 / AC-1: split every N', () => assert.deepEqual(chunk(5, 2), [[0, 1], [2, 3], [4]]));
test('UC-104 / AC-2 and AC-5: page ranges', () => { assert.deepEqual(parsePages('1, 3-4', 5), [0, 2, 3]); for (const bad of ['9', '0', '3-1', 'x', '']) assert.throws(() => parsePages(bad, 5), e => /1-\{count\}/.test(e.message) && e.vars.count === 5); });
test('marks land in the right place on rotated pages', () => {
  const box = { x: 0, y: 0, width: 600, height: 800 };
  assert.deepEqual([0, 90, 180, 270].map(r => toPdfPoint(box, r, 10, 20)), [[10, 780], [20, 10], [590, 20], [580, 790]]);
});
test('UC-100 / AC-1 and AC-3: marks and form fields are saved', async () => {
  const d = await lib.PDFDocument.create(), p = d.addPage([595, 842]), f = d.getForm().createTextField('name'); f.addToPage(p, { x: 50, y: 600, width: 200, height: 20 });
  const base = { page: 0, x: 60, y: 60, w: 80, h: 40, size: 2, color: '#ff0000' };
  const marks = [...['whiteout', 'highlight', 'rect', 'ellipse', 'check', 'cross', 'line', 'arrow'].map(type => ({ ...base, type })), { ...base, type: 'draw', points: [[0, 0], [1, 1]] }, { ...base, type: 'text', text: 'Xin chào\nHello', size: 14 }, { ...base, type: 'link', href: 'https://example.com/a(b)' }];
  const out = await lib.PDFDocument.load(await applyMarks(lib, fontkit, font, await d.save(), marks, { name: 'Ánh' }));
  assert.equal(out.getForm().getTextField('name').getText(), 'Ánh');
  await assert.rejects(applyMarks(lib, fontkit, font, await d.save(), [{ ...base, type: 'text', text: '漢' }]), e => /not supported/.test(e.message) && e.vars.c === '漢');
});
test('UC-131 / AC-6: right-to-left text is refused, not drawn wrong', async () => {
  const d = await lib.PDFDocument.create(); d.addPage();
  for (const text of ['مرحبا', 'שלום']) await assert.rejects(applyMarks(lib, fontkit, font, await d.save(), [{ page: 0, x: 9, y: 9, size: 12, color: '#000000', type: 'text', text }]), /Right-to-left/);
});
test('UC-102 / AC-8: dragging a selection moves it as a block', async () => {
  const { moveTo } = await import('../public/core.js'), [a, b, c, d, e] = 'abcde';
  assert.deepEqual(moveTo([a, b, c, d, e], new Set([b, d]), e, true), [a, c, e, b, d]);
  assert.deepEqual(moveTo([a, b, c, d, e], new Set([d, e]), a, false), [d, e, a, b, c]);
  assert.deepEqual(moveTo([a, b, c], new Set([b]), b, true), [a, b, c]); // dropped on itself
});
