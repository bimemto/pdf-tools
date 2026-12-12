# Entity Model — Documents Context

> Business nouns only: meaning, states, relationships. Not an ERD (no indexes, datatypes, foreign keys).

## Document
- **Represents:** a file the visitor selected for one task
- **States:** selected, rejected, processing, ready
- **Has many:** Page
- **Rules:** at most 100 MB; the original on the visitor's device is never changed

## Page
- **Represents:** one sheet of a PDF, with an order, rotation and visible area
- **Has many:** Mark
- **Rules:** a PDF always keeps at least one page

## Mark
- **Represents:** something added on a page: text, highlight, drawing, shape, image, signature, whiteout, link
- **States:** placed, undone, applied
- **Rules:** belongs to one page; becomes part of the document on download

## Tool
- **Represents:** one task a visitor can complete, with accepted inputs, options and an output
- **States:** available, unavailable (its engine or AI key is missing)

## Job
- **Represents:** one server-side run of a Tool on one or more Documents
- **States:** running, succeeded, failed, timed out
- **Rules:** its files are deleted when the response ends, whatever the outcome

## History
- v1 (2026-12-11, bimemto): initial
