// Renders every public page in every language to plain HTML, so crawlers and visitors without scripts get the full content.
import { TOOLS, CATS, MAX, localize } from './tools.js';
import { LANGS, RTL, DICTS, tr, clientKeys } from './i18n.js';

export const BRAND = 'PaperKit';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const inCat = c => TOOLS.filter(t => t.cat === c);
/** English lives at the root, other languages under /<code>: /vi, /vi/merge-pdf. */
export const href = (lang, p) => lang === 'en' ? p : p === '/' ? '/' + lang : `/${lang}${p}`;
const CLIENT = [...new Set(clientKeys())];

/** Returns Map path -> { type, body, status? } for every page, the sitemaps and robots.txt. 404 pages are keyed '404:<lang>'. */
export function buildSite(site, lastmod, { source, contact } = {}) {
  const out = new Map(), html = (p, body, status) => out.set(p, { type: 'text/html; charset=utf-8', body, status });
  const xml = (p, body) => out.set(p, { type: 'application/xml', body: `<?xml version="1.0" encoding="UTF-8"?>\n${body}` });
  const NS = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"', row = p => `<loc>${site}${p}</loc><lastmod>${lastmod}</lastmod>`;

  for (const lang of Object.keys(LANGS)) {
    const T = tr(lang), E = (s, v) => esc(T(s, v)), H = p => href(lang, p);
    const mail = contact && esc(contact), write = s => mail ? `<p>${E(s)} <a href="mailto:${mail}">${mail}</a></p>` : '';
    const loc = new Map(TOOLS.map(t => [t, localize(t, T)]));
    const cats = Object.fromEntries(Object.entries(CATS).map(([k, c]) => [k, { path: c.path, name: T(c.name), blurb: T(c.blurb) }]));
    const links = ts => `<ul class="grid">${ts.map(t => `<li><a href="${H('/' + t.slug)}"><b>${esc(loc.get(t).name)}</b><span>${esc(loc.get(t).intro)}</span></a></li>`).join('')}</ul>`;
    const crumbs = (...items) => ({ '@type': 'BreadcrumbList', itemListElement: [[T('Home'), '/'], ...items].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site + H(p) })) });
    const trail = (...items) => `<nav class="crumbs" aria-label="${E('Breadcrumb')}"><a href="${H('/')}">${E('Home')}</a> / ${items.map(([n, p], i) => i < items.length - 1 ? `<a href="${H(p)}">${esc(n)}</a> / ` : `<span aria-current="page">${esc(n)}</span>`).join('')}</nav>`;
    const strings = Object.fromEntries(CLIENT.filter(k => DICTS[lang][k]).map(k => [k, DICTS[lang][k]]));

    function layout({ path, title, desc, body, data = [], noindex }) {
      const url = site + H(path), full = `${title} | ${BRAND}`;
      const alt = Object.keys(LANGS).map(l => `<link rel="alternate" hreflang="${l}" href="${site}${href(l, path)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${site}${path}">`;
      return `<!doctype html>
<html lang="${lang}"${RTL.has(lang) ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">${alt}`}
<meta property="og:type" content="website"><meta property="og:site_name" content="${BRAND}"><meta property="og:locale" content="${lang}"><meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${site}/og.png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(full)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${site}/og.png">
<meta name="theme-color" content="#14532d"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css">
${data.length ? `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': data })}</script>` : ''}</head><body>
<a class="skip" href="#main">${E('Skip to content')}</a>
<header><a class="logo" href="${H('/')}">${BRAND}</a><nav aria-label="${E('Main')}">${Object.values(cats).map(c => `<a href="${H(c.path)}">${esc(c.name)}</a>`).join('')}</nav></header>
<main id="main">${body}</main>
<footer>${Object.entries(cats).map(([k, c]) => `<section><h2><a href="${H(c.path)}">${esc(c.name)}</a></h2><ul>${inCat(k).map(t => `<li><a href="${H('/' + t.slug)}">${esc(loc.get(t).name)}</a></li>`).join('')}</ul></section>`).join('')}
<nav class="langs" aria-label="${E('Language')}">${Object.entries(LANGS).map(([l, [n]]) => `<a href="${href(l, path)}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${esc(n)}</a>`).join('')}</nav>
<p><a href="${H('/privacy')}">${E('Privacy')}</a> · <a href="${H('/terms')}">${E('Terms of use')}</a>${mail ? ` · <a href="mailto:${mail}">${E('Contact')}</a>` : ''}${source ? ` · <a href="${esc(source)}">${E('Source code')}</a>` : ''}</p></footer></body></html>`;
    }

    function widget(t) {
      const opt = [], radio = (v, l) => `<label><input type="radio" name="level" value="${v}"${v === 'medium' ? ' checked' : ''}> ${E(l)}</label>`;
      if (t.level) opt.push(`<fieldset><legend>${E('Compression')}</legend>${radio('high', 'High: smallest file')}${radio('medium', 'Medium: good balance')}${radio('low', 'Low: best quality')}</fieldset>`);
      if (t.password) opt.push(`<label>${E('Password')} <input type="password" name="password" required maxlength="127" autocomplete="${t.password === 2 ? 'new-password' : 'off'}"></label>`);
      if (t.password === 2) opt.push(`<label>${E('Repeat password')} <input type="password" name="password2" required maxlength="127" autocomplete="new-password"></label>`);
      if (t.ocr) opt.push(`<label>${E('Document language')} <select name="lang">${Object.entries(LANGS).map(([l, [n, , code]]) => `<option value="${code}"${l === lang ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`);
      if (t.ocr === true) opt.push(`<label>${E('Save as')} <select name="output"><option value="pdf">${E('Searchable PDF')}</option><option value="txt">${E('Text file')}</option></select></label>`);
      if (t.ai) opt.push(`<label class="note"><input type="checkbox" name="consent" required> ${E('I agree that the text of this document is sent to the AI providers of PaperKit AI to create the answer.')} <a href="${H('/privacy')}">${E('Privacy')}</a></label>`);
      if (t.ai === 'ask') opt.push(`<label>${E('Question (leave empty for a summary)')} <textarea name="question" maxlength="2000" rows="2"></textarea></label>`);
      if (t.ai === 'translate') opt.push(`<label>${E('Translate into')} <input name="language" required maxlength="60" value="${esc(LANGS[lang][0])}"></label>`);
      if (t.kind === 'split') opt.push(`<label>${E('Pages in each part')} <input type="number" name="every" min="1" value="1" required></label>`);
      if (t.kind === 'extract') opt.push(`<label>${E('Pages to keep')} <input name="pages" placeholder="1,3-5" required></label>`);
      if (t.crop) opt.push(`<fieldset class="row"><legend>${E('Trim from each side, in points')}</legend>${['Top', 'Right', 'Bottom', 'Left'].map(s => `<label>${E(s)} <input type="number" name="${s.toLowerCase()}" min="0" value="0"></label>`).join('')}</fieldset>`);
      const act = { merge: 'Merge', split: 'Split', extract: 'Extract', pages: 'Download PDF' }[t.kind] || { compress: 'Compress', protect: 'Protect', unlock: 'Unlock', ocr: 'Recognize text', ai: t.ai === 'ask' ? 'Get answer' : 'Translate' }[t.op] || 'Convert';
      const cfg = { slug: t.slug, kind: t.kind, op: t.op, accept: t.accept, multiple: !!t.multiple, start: t.start, max: MAX };
      const types = t.accept.map(e => e.toUpperCase()).join(', ');
      return `<form id="tool" data-tool="${esc(JSON.stringify(cfg))}">
<label class="drop"><input type="file" name="files" accept="${t.accept.map(e => '.' + e).join(',')}"${t.multiple ? ' multiple' : ''}><b>${E(t.multiple ? 'Choose files' : 'Choose a file')}</b><span>${E(t.multiple ? 'or drop them here. {types}, up to 100 MB each' : 'or drop it here. {types}, up to 100 MB', { types })}</span></label>
${t.blank ? `<button type="button" id="blank">${E('Start with a blank page')}</button>` : ''}<ol id="files"></ol><div id="work"></div>
${t.kind === 'editor' ? '' : `<div id="options">${opt.join('')}<button type="submit" disabled>${E(act)}</button></div>`}
<p id="status" role="status" aria-live="polite"></p><div id="result"></div><noscript>${E('This tool needs JavaScript to run.')}</noscript></form>
${Object.keys(strings).length ? `<script type="application/json" id="i18n">${json(strings)}</script>` : ''}<script type="module" src="/app.js"></script>`;
    }

    function toolPage(t) {
      const c = cats[t.cat], x = loc.get(t), rel = inCat(t.cat).filter(y => y !== t);
      const at = inCat(t.cat).indexOf(t), related = [...rel.slice(at), ...rel.slice(0, at)].slice(0, 8);
      return layout({
        path: '/' + t.slug, title: x.title, desc: x.desc,
        data: [
          { '@type': 'WebApplication', name: `${BRAND} ${x.name}`, url: site + H('/' + t.slug), description: x.desc, inLanguage: lang, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
          crumbs([c.name, c.path], [x.name, '/' + t.slug]),
          { '@type': 'FAQPage', mainEntity: x.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
        ],
        body: `${trail([c.name, c.path], [x.name])}
<h1>${esc(x.name)}</h1><p class="lead">${esc(x.intro)}</p>${widget(t)}
<section><h2>${E('How it works')}</h2><ol>${x.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></section>
<section class="points">${x.points.map(([h, p]) => `<div><h2>${esc(h)}</h2><p>${esc(p)}</p></div>`).join('')}</section>
<section><h2>${E('Questions and answers')}</h2>${x.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<section><h2>${E('Related tools')}</h2>${links(related)}</section>`,
      });
    }

    html(H('/'), layout({
      path: '/', title: T('Free PDF Editor, Converter and Page Tools'), desc: T('Edit, sign, merge, split, compress and convert PDF files for free. No account, no watermark, and many tools run entirely in your browser.'),
      data: [{ '@type': 'WebSite', name: BRAND, url: site + H('/'), inLanguage: lang }],
      body: `<h1>${E('Every PDF job, free')}</h1><p class="lead">${E('Pick a task. There is no account and no watermark, and most page tools never upload your file.')}</p>
<p><a class="cta" href="${H('/edit-pdf')}">${E('Edit a PDF')}</a></p>${Object.entries(cats).map(([k, c]) => `<section><h2><a href="${H(c.path)}">${esc(c.name)}</a></h2><p>${esc(c.blurb)}</p>${links(inCat(k).slice(0, 8))}<p><a href="${H(c.path)}">${E('All {n} tools: {name}', { n: inCat(k).length, name: c.name })}</a></p></section>`).join('')}`,
    }));
    for (const [k, c] of Object.entries(cats)) html(H(c.path), layout({
      path: c.path, title: T('{name}: Free Online Tools', { name: c.name }), desc: `${c.blurb} ${T('Compare {n} free tools, all usable with no account.', { n: inCat(k).length })}`,
      data: [crumbs([c.name, c.path])], body: `${trail([c.name])}<h1>${esc(c.name)}</h1><p class="lead">${esc(c.blurb)}</p>${links(inCat(k))}`,
    }));
    html(H('/privacy'), layout({
      path: '/privacy', title: T('Privacy'), desc: T('How this app handles your files: what stays in the browser, what is processed on the server, and when it is deleted.'),
      body: `<h1>${E('Privacy')}</h1><h2>${E('In your browser')}</h2><p>${E('Editing, signing, organizing, merging, splitting and extracting happen on your device. One exception: a password-protected PDF is sent to the server to be unlocked with the password you enter.')}</p>
<h2>${E('On the server')}</h2><p>${E('Conversion, compression, protection, unlocking and text recognition run on the server hosting this app. Files live in a temporary folder that is deleted when the response ends.')}</p>
<h2>${E('AI tools')}</h2><p>${E('PaperKit AI (Summarize and Translate) works with outside AI providers. Only after you agree, the text of your document passes through OpenRouter (United States) to the AI model provider, OpenAI, to create the answer. These providers do not keep the text after answering and do not use it to train AI. No other tool sends your files to an AI service.')}</p><h2>${E('Tracking')}</h2><p>${E('This app sets no cookies and has no analytics.')} ${E('To count free AI requests, your browser keeps a random number on this device. It is not linked to your identity and is never sold or shared.')}</p>${mail ? `<h2>${E('Your data')}</h2>${write('To ask about, correct or delete data related to you, write to:')}` : ''}`,
    }));
    html(H('/terms'), layout({
      path: '/terms', title: T('Terms of use'), desc: T('The rules for using this free PDF toolkit: fair use, your files, AI answers and how to contact us.'),
      body: `<h1>${E('Terms of use')}</h1><p>${E('By using this app you accept these terms.')}</p>
<h2>${E('The service')}</h2><p>${E('The tools are free and provided as they are, without any warranty. Check important results, including conversions and AI answers, before you rely on them.')}</p>
<h2>${E('Your files')}</h2><p>${E('Only upload files you have the right to use. Do not use this app for anything illegal, to remove protection from documents that are not yours, or to overload the service.')}</p>
<h2>${E('Limits')}</h2><p>${E('Usage limits keep the service free for everyone. They may change at any time.')}</p>
<h2>${E('Liability')}</h2><p>${E('As far as the law allows, we are not responsible for losses caused by using this app or by not being able to use it.')}</p>
<h2>${E('Changes')}</h2><p>${E('These terms may change. The version on this page is the one that applies.')}</p>
${mail ? `<h2>${E('Contact')}</h2>${write('Questions, requests about your data or reports of misuse:')}` : ''}`,
    }));
    for (const t of TOOLS) html(H('/' + t.slug), toolPage(t));
    html('404:' + lang, layout({ path: '/', noindex: true, title: T('Page not found'), desc: T('This page does not exist.'), body: `<h1>${E('Page not found')}</h1><p class="lead">${E('Try one of these instead.')}</p>${links(TOOLS.slice(0, 12))}` }), 404);
    xml(`/sitemaps/${lang}.xml`, `<urlset ${NS}>${['/', ...Object.values(CATS).map(c => c.path), '/privacy', '/terms', ...TOOLS.map(t => '/' + t.slug)].map(p => `<url>${row(H(p))}</url>`).join('')}</urlset>`);
  }
  xml('/sitemap.xml', `<sitemapindex ${NS}>${Object.keys(LANGS).map(l => `<sitemap>${row(`/sitemaps/${l}.xml`)}</sitemap>`).join('')}</sitemapindex>`);
  out.set('/robots.txt', { type: 'text/plain', body: `User-agent: *\nDisallow: /api/\n\nSitemap: ${site}/sitemap.xml\n` });
  return out;
}
