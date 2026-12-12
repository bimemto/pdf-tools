# BR-001: Free self-hosted PDF toolkit

## Metadata
- **ID:** BR-001
- **Status:** in-progress
- **Owner:** bimemto
- **Stakeholders:** bimemto
- **Target Quarter:** 2026-Q4

## Background
Commercial online PDF suites (reference product inspected 2026-12-11: pdfguru.com) require a subscription after the first download and upload every document to a third party. The owner wants the same everyday capabilities in an app they run themselves, under its own name, design and copy.

## Goal
Every in-scope document tool completes from file selection to downloaded result with no account, payment or third-party upload.

## Success Metrics
- In-scope tools usable without payment: from 0 → 100%, measured via the automated test run, baseline 2026-12
- Paid steps between upload and download: from 1 (reference product) → 0, measured via manual walkthrough, baseline 2026-12

## In Scope
- Edit, annotate, fill, sign; organize, rotate, crop, delete and extract pages; merge; split; compress; protect; unlock
- Conversion between PDF, office, image, ebook, audio and video formats; OCR
- Summarize, question and translate a document when the owner supplies an AI key

## Out of Scope
- Accounts, subscriptions, payments, cloud file storage, share links
- AI music, vocal and noise removal, speech tools, photo watermark removal, video editor
- The reference product's form library, template library and blog; CAD formats (DWG, DXF)
- Any reuse of the reference product's name, logo, text, images or reviews

## Related Use Cases
- UC-100 to UC-109

## Constraints
- **Technical:** runs on one machine; conversion engines must be free software
- **Regulatory:** unlocking needs the document's password; passwords are never bypassed or guessed
- **Timeline:** none

## Open Questions
- [x] Will the app be public? Yes, later (2026-12-12, user). Rate limits in UC-110; HTTPS through the proxy profile.
- [ ] Which domain, and who reviews the AGPL obligations of Ghostscript and PyMuPDF before launch?
- [ ] Are CAD conversions needed? No free engine of acceptable quality is assumed.

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-12, bimemto): going public later; UC-110 added
