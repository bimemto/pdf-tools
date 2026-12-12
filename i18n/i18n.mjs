// npm run i18n            -> rewrites i18n/en.json, the list of every English string, from the code
// npm run i18n -- check   -> checks every translation file; exit code 1 on a problem
// npm run i18n -- check vi de
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { buildSite } from '../pages.js';
import { LANGS, SEEN, clientKeys, errorKeys } from '../i18n.js';

const at = f => new URL(f, import.meta.url), site = buildSite('https://x', '2026-01-01', { source: 'https://x', contact: 'a@x' });
const keys = [...new Set([...SEEN, ...clientKeys(), ...errorKeys()])].filter(k => /\p{L}/u.test(k)).sort();
const [cmd, ...only] = process.argv.slice(2);
if (cmd !== 'check') {
  writeFileSync(at('en.json'), JSON.stringify(Object.fromEntries(keys.map(k => [k, k])), null, 1) + '\n');
  console.log(`i18n/en.json: ${keys.length} strings`);
  process.exit();
}

export const problems = lang => {
  const out = [], f = at(`${lang}.json`);
  if (!existsSync(f)) return ['missing file'];
  let d; try { d = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { return ['bad JSON: ' + e.message]; }
  const ph = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join();
  for (const k of keys) {
    if (typeof d[k] !== 'string' || !d[k].trim()) out.push(`missing: ${JSON.stringify(k)}`);
    else if (ph(d[k]) !== ph(k)) out.push(`placeholders differ: ${JSON.stringify(k)} -> ${JSON.stringify(d[k])}`);
  }
  for (const k of Object.keys(d)) if (!keys.includes(k)) out.push(`not used any more: ${JSON.stringify(k)}`);
  // Search snippets: title <= 60 and description <= 160 characters, both unique within the language.
  const pages = [...site].filter(([p, v]) => v.type.startsWith('text/html') && !p.startsWith('404') && (lang === 'en' ? !/^\/[a-z]{2}(-tw)?(\/|$)/.test(p) || !LANGS[p.split('/')[1]] : p === '/' + lang || p.startsWith(`/${lang}/`)));
  for (const [re, max] of [[/<title>(.*?)<\/title>/, 60], [/name="description" content="(.*?)"/, 160]]) {
    const seen = new Map();
    for (const [p, v] of pages) {
      const s = re.exec(v.body)[1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));
      if (s.length > max) out.push(`too long (${s.length} > ${max}) on ${p}: ${s}`);
      if (seen.has(s)) out.push(`same text on ${seen.get(s)} and ${p}: ${s}`); else seen.set(s, p);
    }
  }
  return out;
};

let bad = 0;
for (const l of only.length ? only : Object.keys(LANGS).filter(l => l !== 'en')) {
  const p = problems(l); bad += p.length;
  console.log(`${l}: ${p.length ? p.length + ' problems' : 'ok'}`); p.slice(0, 40).forEach(x => console.log('  ' + x));
}
process.exit(bad ? 1 : 0);
