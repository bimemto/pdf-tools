# UC-100: Edit a PDF in the browser

## Metadata
- **ID:** UC-100
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor

## Trigger
Opens the editor with a PDF

## Preconditions
- The document is at most 100 MB

## Main Flow
1. The visitor selects a PDF
2. The system shows the pages, thumbnails and toolbar
3. The visitor adds text, highlights, drawings, shapes, checks, crosses, images, links or whiteout
4. The visitor moves, changes or deletes marks
5. The visitor downloads the edited PDF

## Alternative Flows
- **3a. Replace existing text:** the visitor clicks a line of text; the system covers it and puts an editable copy in its place
- **3b. Fill a form:** the visitor types into the form fields already in the PDF
- **4a. Undo or redo:** the last change is reversed or reapplied
- **5a. Print:** the edited PDF opens in the print dialog

## Exceptions
- **E1. File too large:** a file over 100 MB is refused before processing, with the limit named
- **E2. Unreadable file:** a damaged or wrong-type file is refused with a message; other selected files stay
- **E3. Password needed:** the system asks for the password; a wrong one is refused and can be retried

## Postconditions
- A new PDF contains the marks; the original is unchanged

## Acceptance Criteria
### AC-1: Text is saved
Given: an open PDF
When: the visitor adds the text "Hello" to page 1 and downloads
Then: the text of page 1 in the downloaded PDF contains "Hello"

### AC-2: Replace existing text
Given: a page with the line "Sample page 1"
When: the visitor changes it to "Changed" and downloads
Then: the page shows "Changed" where the old line was

### AC-3: Fill a form
Given: a PDF with a text field
When: the visitor types "Ann" and downloads
Then: the field value in the downloaded PDF is "Ann"

### AC-4: Undo and redo
Given: one added mark
When: the visitor selects undo, then redo
Then: the mark disappears, then returns in the same place

### AC-5: Print
Given: an edited PDF
When: the visitor selects print
Then: the print view contains the marks

### AC-6: File over the limit
Given: a 101 MB file
When: the visitor selects it
Then: the file is refused with a message naming the 100 MB limit
And: no processing starts

### AC-7: Unreadable file
Given: a text file renamed to .pdf
When: the visitor selects it
Then: a message says the file cannot be read
And: no download is offered

### AC-8: Locked PDF
Given: a PDF with an open password
When: the visitor enters a wrong password, then the right one
Then: the first attempt shows an error and the second shows the pages

## Dependencies
- **Upstream UC:** none
- **Downstream UC:** UC-101, UC-102
- **External Systems:** none

## Notes
Replaced text is covered, not deleted, so the original can still be extracted. The editor must say that whiteout is not redaction. Open question: is true redaction needed?

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation. Spec not yet reviewed by a second person.
