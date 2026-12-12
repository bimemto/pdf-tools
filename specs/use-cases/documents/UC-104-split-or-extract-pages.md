# UC-104: Split a PDF or extract pages

## Metadata
- **ID:** UC-104
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor

## Trigger
Opens Split or Extract

## Preconditions
- The document is at most 100 MB

## Main Flow
1. The visitor selects a PDF
2. The visitor chooses to split after every N pages
3. The system makes one PDF per part
4. The visitor downloads a ZIP of the parts

## Alternative Flows
- **2a. Extract:** the visitor enters pages such as "1,3-5" and receives one PDF

## Exceptions
- **E1. File too large:** a file over 100 MB is refused before processing, with the limit named
- **E2. Unreadable file:** a damaged or wrong-type file is refused with a message; other selected files stay
- **E3. Invalid pages:** pages outside the document or unreadable ranges are refused with a message

## Postconditions
- The parts contain the chosen pages

## Acceptance Criteria
### AC-1: Split every N
Given: a 5-page PDF and N = 2
When: the visitor splits
Then: the ZIP has 3 PDFs of 2, 2 and 1 pages

### AC-2: Extract
Given: a 5-page PDF and "1,3-4"
When: the visitor extracts
Then: one PDF has pages 1, 3 and 4

### AC-3: File over the limit
Given: a 101 MB file
When: the visitor selects it
Then: the file is refused with a message naming the 100 MB limit
And: no processing starts

### AC-4: Unreadable file
Given: a text file renamed to .pdf
When: the visitor selects it
Then: a message says the file cannot be read
And: no download is offered

### AC-5: Invalid pages
Given: a 5-page PDF and "9"
When: the visitor extracts
Then: a message names the valid range 1-5

### AC-6: See the parts before splitting
Given: a 3-page PDF and 2 pages in each part
When: the page grid is shown
Then: pages 1 and 3 are labelled Part 1 and Part 2, and the labels follow every change of order or part size

### AC-7: Remove or reorder pages before splitting
Given: a 3-page PDF with page 2 deleted and 1 page in each part
When: the visitor splits
Then: the ZIP holds two files: page 1, and page 3

## Dependencies
- **Upstream UC:** none
- **Downstream UC:** none
- **External Systems:** none

## Notes
none

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation. Spec not yet reviewed by a second person.
- v3 (2026-12-12, bimemto): split uses the page grid (UC-102 AC-8, AC-9)
