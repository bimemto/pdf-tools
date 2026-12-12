# PaperKit

A free, self-hosted PDF toolkit: edit, sign, organize, merge, split, compress, protect, OCR and convert. 98 tools, each on its own search-friendly page, in 25 languages (English at `/`, others under `/vi`, `/de`, `/zh-tw`…).

## Run

```sh
docker compose up -d --build     # http://localhost:3456
```

The first build downloads the conversion engines and takes several minutes. Optional settings, in `.env`:

| Setting | Purpose |
|---|---|
| `APP_PORT` | Local port, default 3456 |
| `SITE_URL` | Public address. Canonical links and sitemaps use it, so set it before going live |
| `THOTHAN_API_KEY` | Turns on Summarize and Translate through Thothan (Appota). Usage is billed to your account |
| `THOTHAN_AGENT_ID`, `THOTHAN_BASE_URL` | Thothan agent and API address. Defaults `inbox` and `https://thothan.appota.ai/api/v1` |
| `JOBS_PER_10_MIN`, `MAX_UPLOADS` | Jobs per visitor and uploads in progress. Defaults 30, 6 |
| `AI_PER_DAY`, `AI_PER_IP_DAY` | Free AI uses per browser and per connection each day. Defaults 5, 30. A failed request is not counted |
| `APP_MEMORY` | Container memory cap, default 4g |
| `SOURCE_URL` | Source code link in the footer, default this repository |
| `CONTACT_EMAIL` | Contact address shown in the footer, on Terms of use and on Privacy. Empty hides it |

`npm start` also works without Docker. Browser tools (edit, sign, organize, merge, split) then work fully; conversion tools report which engine is missing.

## Test

```sh
npm test                                                             # PDF logic and SEO
docker run --rm paperkit node --test test/engines.test.js            # every conversion
npm run e2e                                                          # browser walkthrough, app must be running
```

## Where things are

- `specs/`: requirements and acceptance criteria
- `tools.js`: the tool list. Add an entry here to get a page, sitemap row and upload checks
- `engines.js`, `helpers.py`: server-side conversions
- `pages.js`: HTML, metadata, structured data, sitemaps
- `i18n.js`, `i18n/`: languages and translations, keyed by the English text
- `public/`: browser code. `core.js` holds the PDF logic

## Translations

Text is written in English in the code; `i18n/<lang>.json` maps each English string to its translation. After changing or adding English text:

```sh
npm run i18n            # refresh i18n/en.json, the full list of strings
npm run i18n -- check   # lists missing or stale translations and over-long titles per language
```

A missing translation falls back to English, and `npm test` fails until every language is complete. The translations were written by an AI model: have native speakers review at least the titles and descriptions before launch.

## Going public

1. Point a domain at the server and put these in `.env`: `DOMAIN=pdf.example.com`, `SITE_URL=https://pdf.example.com`, `TRUST_PROXY=1`.
2. `docker compose --profile public up -d --build`. Caddy fetches the HTTPS certificate and forwards to the app; the app itself stays on localhost.
3. Submit `https://<domain>/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

Already in place: per-visitor limits, a cap on uploads in progress, a container memory cap. Still open:
- **Licenses.** Ghostscript and PyMuPDF (used by PDF to Word) are AGPL. Running them for the public means offering your source code: the footer links to `SOURCE_URL` (this repository by default), or replace those engines. Get this checked before launch.
- **Uploads are held in memory.** Fine for one server with the cap above; streaming them to disk is the next step for heavy traffic.
- **The limits live in memory** and reset on restart. Use the proxy or a shared store if you run several copies.
- **AI cost.** Anyone can use Summarize and Translate with your key, up to `AI_PER_DAY` uses a day per browser and `AI_PER_IP_DAY` per connection. The browser quota is easy to reset by clearing site data; real per-user limits need accounts, which come with paid plans. Leave `THOTHAN_API_KEY` empty to turn them off.
