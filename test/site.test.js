import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSite } from '../pages.js';
import { TOOLS, CATS } from '../tools.js';
import { LANGS } from '../i18n.js';
import { execFileSync } from 'node:child_process';

const S = 'https://example.test', site = buildSite(S, '2026-01-01');
const un = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));
const get = (h, re) => un(re.exec(h)?.[1] ?? '');
const html = [...site].filter(([p, v]) => v.type.startsWith('text/html') && !p.startsWith('404'));
const langOf = p => LANGS[p.split('/')[1]] ? p.split('/')[1] : 'en';

test('UC-130 / AC-1: content without scripts', () => { for (const t of TOOLS) { const h = site.get('/' + t.slug).body; assert.equal(h.match(/<h1/g).length, 1, t.slug); assert.ok(h.includes('type="file"')); assert.ok(t.steps.every(s => un(h).includes(s))); } });
test('UC-130 / AC-2: unique metadata within limits', () => {
  for (const [re, max] of [[/<title>(.*?)<\/title>/, 60], [/name="description" content="(.*?)"/, 160]]) {
    const seen = html.map(([p, v]) => [p, get(v.body, re)]);
    for (const [p, v] of seen) assert.ok(v && v.length <= max, `${p}: ${v.length}`);
    for (const l of Object.keys(LANGS)) { const mine = seen.filter(([p]) => langOf(p) === l); assert.equal(new Set(mine.map(x => x[1])).size, mine.length, l); }
  }
});
test('UC-130 / AC-3: canonical and social tags', () => { for (const [p, v] of html) { assert.equal(get(v.body, /rel="canonical" href="(.*?)"/), S + p); for (const k of ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card']) assert.ok(v.body.includes(`"${k}"`), k); } });
test('UC-130 / AC-4: structured data matches the page', () => {
  for (const t of TOOLS) {
    const h = site.get('/' + t.slug).body, g = JSON.parse(/ld\+json">(.*?)<\/script>/.exec(h)[1])['@graph'], visible = un(h.replace(/<script.*?<\/script>/gs, ''));
    assert.deepEqual(g.map(x => x['@type']), ['WebApplication', 'BreadcrumbList', 'FAQPage']);
    for (const q of g[2].mainEntity) assert.ok(visible.includes(q.name) && visible.includes(q.acceptedAnswer.text));
    assert.doesNotMatch(JSON.stringify(g), /rating\b|review/i);
  }
});
test('UC-130 / AC-5: sitemaps list every page once', () => {
  assert.ok(site.get('/robots.txt').body.includes(S + '/sitemap.xml'));
  const locs = b => [...b.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].slice(S.length));
  const urls = locs(site.get('/sitemap.xml').body).flatMap(p => locs(site.get(p).body));
  assert.deepEqual([...urls].sort(), html.map(x => x[0]).sort());
});
test('UC-130 / AC-6 and AC-7: hubs, 404, and no dead internal links', () => {
  for (const [k, c] of Object.entries(CATS)) for (const t of TOOLS.filter(t => t.cat === k)) assert.ok(site.get(c.path).body.includes(`href="/${t.slug}"`));
  for (const l of Object.keys(LANGS)) assert.equal(site.get('404:' + l).status, 404);
  for (const [p, v] of html) for (const [, h] of v.body.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) assert.ok(site.has(h), `${p} -> ${h}`);
});

test('UC-131 / AC-1: every page links all 25 language versions and itself', () => {
  assert.equal(Object.keys(LANGS).length, 25);
  for (const [p, v] of html) {
    const alt = [...v.body.matchAll(/hreflang="([\w-]+)" href="(.*?)"/g)].map(m => [m[1], m[2].slice(S.length)]);
    assert.equal(alt.length, 26, p);
    for (const [l, h] of alt) assert.ok(site.has(h), `${p}: ${l} -> ${h}`);
    assert.deepEqual(alt.find(a => a[0] === langOf(p))[1], p);
  }
});
test('UC-131 / AC-2: language and direction are declared', () => {
  assert.match(site.get('/ar/merge-pdf').body, /<html lang="ar" dir="rtl">/);
  assert.match(site.get('/he').body, /<html lang="he" dir="rtl">/);
  assert.match(site.get('/vi/merge-pdf').body, /<html lang="vi">/);
  assert.match(site.get('/merge-pdf').body, /<html lang="en">/);
});
test('UC-131 / AC-3: every translation is complete and fits search snippets', () => {
  execFileSync('node', ['i18n/i18n.mjs', 'check'], { stdio: 'pipe' });
});
test('UC-131 / AC-4: OCR and Translate default to the page language', () => {
  const h = site.get('/ja/pdf-ocr').body; assert.match(h, /<option value="jpn" selected>/); assert.equal(h.match(/<option value="\w+"/g).length, 25 + 2);
  assert.match(site.get('/de/translate-pdf').body, /name="language" required maxlength="60" value="Deutsch"/);
});
test('Terms page and contact link only when an address is set', () => {
  const on = buildSite(S, '2026-01-01', { contact: 'a@b.test' });
  for (const p of ['/terms', '/vi/terms']) { assert.ok(site.get(p)); assert.ok(on.get(p).body.includes('mailto:a@b.test')); assert.doesNotMatch(site.get(p).body, /mailto:/); }
  assert.ok(on.get('/privacy').body.includes('mailto:a@b.test'));
  assert.ok(site.get('/sitemaps/vi.xml').body.includes('/vi/terms'));
});
