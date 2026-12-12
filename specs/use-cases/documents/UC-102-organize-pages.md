# UC-102: Organize the pages of a PDF

## Metadata
- **ID:** UC-102
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor

## Trigger
Opens a page tool (organize, rotate, crop, delete) with a PDF

## Preconditions
- The document is at most 100 MB

## Main Flow
1. The visitor selects a PDF
2. The system shows every page as a thumbnail
3. The visitor reorders, rotates, duplicates, deletes or inserts blank pages
4. The visitor downloads the result

## Alternative Flows
- **3a. Crop:** the visitor sets margins to trim from all pages

## Exceptions
- **E1. File too large:** a file over 100 MB is refused before processing, with the limit named
- **E2. Unreadable file:** a damaged or wrong-type file is refused with a message; other selected files stay
- **E3. No pages left:** the last remaining page cannot be deleted

## Postconditions
- The new PDF has the chosen pages, order, rotation and visible area

## Acceptance Criteria
### AC-1: Reorder
Given: a 3-page PDF
When: the visitor moves page 3 to first and downloads
Then: the page order is 3, 1, 2

### AC-2: Rotate
Given: a 3-page PDF
When: the visitor rotates page 1 right once
Then: page 1 is rotated 90 degrees and the others 0

### AC-3: Delete
Given: a 3-page PDF
When: the visitor deletes page 2
Then: the result has pages 1 and 3

### AC-4: Crop
Given: a 595 x 842 pt page
When: the visitor trims 50 pt from each side
Then: the visible area is 495 x 742 pt

### AC-5: File over the limit
Given: a 101 MB file
When: the visitor selects it
Then: the file is refused with a message naming the 100 MB limit
And: no processing starts

### AC-6: Unreadable file
Given: a text file renamed to .pdf
When: the visitor selects it
Then: a message says the file cannot be read
And: no download is offered

### AC-7: No pages left
Given: one remaining page
When: the visitor deletes it
Then: the page stays and a message explains why

### AC-8: Select and drag several pages
Given: pages 2 and 4 of 5 selected with a click and Ctrl/⌘-click (Shift-click selects a range)
When: they are dragged onto the right half of page 5
Then: the order is 1, 3, 5, 2, 4

### AC-9: Delete the selection from the keyboard
Given: one or more selected pages, not all of them
When: the visitor presses Delete or Backspace
Then: those pages are removed; selecting every page and pressing Delete is refused as in AC-7

### AC-10: Pages make room while dragging
Given: a page being dragged over another page
When: the pointer is over that page, before the drop
Then: the dragged pages already show in their new place, faded, and the others slide aside within 0.2 s; cancelling the drag slides everything back. With reduced motion requested, pages move without sliding

## Dependencies
- **Upstream UC:** none
- **Downstream UC:** none
- **External Systems:** none

## Notes
Cropping hides content outside the visible area; it does not remove it.

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation. Spec not yet reviewed by a second person.
- v3 (2026-12-12, bimemto): selection, multi-page drag and Delete key, as in macOS Preview, at the user's request
- v4 (2026-12-12, bimemto): live reordering with slide animation while dragging
