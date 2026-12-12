// Languages, and translation by English source text: a missing entry falls back to English.
import { readFileSync, existsSync } from 'node:fs';

// code: [native name, English name (for the AI prompt), Tesseract OCR model]
export const LANGS = {
  en: ['English', 'English', 'eng'], ar: ['العربية', 'Arabic', 'ara'], cs: ['Čeština', 'Czech', 'ces'], de: ['Deutsch', 'German', 'deu'],
  el: ['Ελληνικά', 'Greek', 'ell'], es: ['Español', 'Spanish', 'spa'], fr: ['Français', 'French', 'fra'], he: ['עברית', 'Hebrew', 'heb'],
  hr: ['Hrvatski', 'Croatian', 'hrv'], hu: ['Magyar', 'Hungarian', 'hun'], id: ['Bahasa Indonesia', 'Indonesian', 'ind'], it: ['Italiano', 'Italian', 'ita'],
  ja: ['日本語', 'Japanese', 'jpn'], ko: ['한국어', 'Korean', 'kor'], nl: ['Nederlands', 'Dutch', 'nld'], pl: ['Polski', 'Polish', 'pol'],
  pt: ['Português', 'Portuguese', 'por'], ro: ['Română', 'Romanian', 'ron'], sk: ['Slovenčina', 'Slovak', 'slk'], th: ['ไทย', 'Thai', 'tha'],
  tr: ['Türkçe', 'Turkish', 'tur'], uk: ['Українська', 'Ukrainian', 'ukr'], vi: ['Tiếng Việt', 'Vietnamese', 'vie'],
  zh: ['简体中文', 'Simplified Chinese', 'chi_sim'], 'zh-tw': ['繁體中文', 'Traditional Chinese', 'chi_tra'],
};
export const RTL = new Set(['ar', 'he']);
export const OCR = new Set(Object.values(LANGS).map(l => l[2]));

const file = l => new URL(`./i18n/${l}.json`, import.meta.url);
export const DICTS = Object.fromEntries(Object.keys(LANGS).map(l => [l, l !== 'en' && existsSync(file(l)) ? JSON.parse(readFileSync(file(l), 'utf8')) : {}]));
export const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m);
export const SEEN = new Set(); // every string a page asked for, for npm run i18n
export const tr = lang => (s, v) => { SEEN.add(s); return fill(DICTS[lang]?.[s] ?? s, v); };

// Strings the browser shows: every T('…') call in the client scripts. Single-quoted literals only.
const CLIENT = ['public/app.js', 'public/editor.js', 'public/core.js'];
export const clientKeys = () => CLIENT.flatMap(f => [...readFileSync(new URL('./' + f, import.meta.url), 'utf8').matchAll(/\bT\('((?:\\'|[^'])*)'/g)].map(m => m[1].replace(/\\'/g, "'")));
// Messages the server sends back: every UserError('…') literal.
export const errorKeys = () => ['server.js', 'engines.js'].flatMap(f => [...readFileSync(new URL('./' + f, import.meta.url), 'utf8').matchAll(/UserError\(\d+, '((?:\\'|[^'])*)'/g)].map(m => m[1].replace(/\\'/g, "'"))).concat('Something went wrong on the server.');
