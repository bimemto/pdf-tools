# /specs — Spec-Driven Development source of truth

The spec is where we agree on *what* the system does. AI writes code, tests and docs around it.
When something is wrong: **fix the spec first, then the test, then the code.**

## Layout
```
specs/
  _templates/                 BR.md, UC.md, entities.md (copy these, don't invent new shapes)
  business-requirements/      BR-NNN-<slug>.md     — why (goal, metrics, scope)
  entities/<context>.md       business nouns, states, relationships per bounded context
  use-cases/<context>/        UC-NNN-<slug>.md     — who does what, flows, exceptions, ACs
  diagrams/                   PlantUML (*.puml)
  fixtures/<context>/         golden inputs/outputs for characterization tests
docs/adr/NNN-<slug>.md        architecture decisions; each links the BR/UC it serves
```

## IDs
| Kind | Format | Scope |
|---|---|---|
| Business requirement | `BR-NNN` | repo-wide |
| Use case | `UC-NNN` | repo-wide, range reserved per context (below) |
| Acceptance criterion | `AC-N` | numbered per UC (`UC-128 / AC-3`) |
| Alternative flow / exception | `2a`, `E1` | per UC |

Reserved UC ranges (blocks of 30, starting at UC-100):

| Context | Range |
|---|---|
| Documents | UC-100 – UC-129 |
| Discovery | UC-130 – UC-159 |

## Status lifecycle
- UC: `draft → reviewed → implemented → deprecated` (deprecated ACs stay in the file, marked `~~deprecated~~`, never deleted)
- BR: `draft → approved → in-progress → done`
- `legacy-unverified`: behaviour reverse-engineered from existing code that the business hasn't confirmed yet. Confirm it, or turn it into an Open Question, before marking the UC `reviewed`.

## Rules (gates)
1. **No AC, no code.** A code PR/MR must link a UC whose ACs cover the change.
2. **Spec PR first.** Spec changes (`specs/**.md` only) are their own PR/MR. Code PRs link the merged spec PR.
3. **Commits carry the ID:** `feat(UC-128): …`, `fix(UC-134): …`, `docs(BR-001): …`, `test(UC-125): …`.
4. **Each AC has ≥1 test** with the ID in its name, e.g. `describe('UC-128 / AC-3: …')`.
5. **Gap found while coding?** Stop and open a small spec PR. Never settle a business question silently in code.
6. **Every spec has `## History`.** Append `vN (date, author): change`.
7. **Don't self-approve.** Each spec PR needs a business reviewer (PO/QA/support) and a technical reviewer.

## Index
- [BR-001: Free self-hosted PDF toolkit](business-requirements/BR-001-free-self-hosted-pdf-toolkit.md)
- [BR-002: Visitors find each tool through search](business-requirements/BR-002-organic-search-traffic.md)
- [Entity Model — Discovery Context](entities/discovery.md)
- [Entity Model — Documents Context](entities/documents.md)
- [UC-100: Edit a PDF in the browser](use-cases/documents/UC-100-edit-a-pdf.md)
- [UC-101: Sign a PDF](use-cases/documents/UC-101-sign-a-pdf.md)
- [UC-102: Organize the pages of a PDF](use-cases/documents/UC-102-organize-pages.md)
- [UC-103: Merge PDFs into one](use-cases/documents/UC-103-merge-pdfs.md)
- [UC-104: Split a PDF or extract pages](use-cases/documents/UC-104-split-or-extract-pages.md)
- [UC-105: Compress a file](use-cases/documents/UC-105-compress-a-pdf.md)
- [UC-106: Protect or unlock a PDF](use-cases/documents/UC-106-protect-or-unlock-a-pdf.md)
- [UC-107: Convert a file to another format](use-cases/documents/UC-107-convert-a-file.md)
- [UC-108: Make a scan searchable](use-cases/documents/UC-108-make-a-scan-searchable.md)
- [UC-109: Summarize, question or translate a document](use-cases/documents/UC-109-ask-ai-about-a-document.md)
- [UC-110: Share a public server fairly](use-cases/documents/UC-110-fair-use-on-a-public-server.md)
- [UC-130: Find and use a tool from a search engine](use-cases/discovery/UC-130-find-a-tool-through-search.md)
- [UC-131: Use the site in my language](use-cases/discovery/UC-131-use-the-site-in-my-language.md)

## History
- v1 (2026-12-11, bimemto): initial. SDD adopted.
- v2 (2026-12-12, bimemto): UC-110, UC-131
