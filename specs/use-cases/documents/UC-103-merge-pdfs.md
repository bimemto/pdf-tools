# UC-103: Merge PDFs into one

## Metadata
- **ID:** UC-103
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor

## Trigger
Opens Merge

## Preconditions
- The document is at most 100 MB

## Main Flow
1. The visitor selects two or more PDFs
2. The visitor puts them in order
3. The system joins them
4. The visitor downloads one PDF

## Alternative Flows
- **1a. Add more files:** more PDFs are appended to the list
- **2a. Sort:** the list is sorted by file name

## Exceptions
- **E1. File too large:** a file over 100 MB is refused before processing, with the limit named
- **E2. Unreadable file:** a damaged or wrong-type file is refused with a message; other selected files stay
- **E3. One file only:** merging is unavailable until two files are present

## Postconditions
- One PDF contains all pages in the chosen order

## Acceptance Criteria
### AC-1: Merge in order
Given: a 3-page A and a 2-page B, with B first
When: the visitor merges
Then: the result has 5 pages and starts with page 1 of B

### AC-2: Add more files
Given: two listed PDFs
When: the visitor adds one
Then: three are listed and the new one is last

### AC-3: Sort
Given: files b.pdf and a.pdf
When: the visitor selects sort
Then: a.pdf is first

### AC-4: File over the limit
Given: a 101 MB file
When: the visitor selects it
Then: the file is refused with a message naming the 100 MB limit
And: no processing starts

### AC-5: Unreadable file
Given: a text file renamed to .pdf
When: the visitor selects it
Then: a message says the file cannot be read
And: no download is offered

### AC-6: One file only
Given: one PDF
When: the visitor looks at the merge action
Then: it is disabled

### AC-7: Arrange pages across files
Given: two PDFs added
When: the visitor drags, rotates or deletes single pages in the page grid (UC-102 AC-8, AC-9)
Then: the merged PDF has exactly those pages in that order, and each page shows the name of its file

### AC-8: Drop another PDF between pages
Given: pages already in the grid
When: a PDF from the desktop is dropped on a page
Then: its pages are inserted before or after that page, depending on the half it was dropped on

## Dependencies
- **Upstream UC:** none
- **Downstream UC:** none
- **External Systems:** none

## Notes
none

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation. Spec not yet reviewed by a second person.
- v3 (2026-12-12, bimemto): page grid replaces the file list; AC-1 order and AC-3 sort now apply to pages, grouped by file name
