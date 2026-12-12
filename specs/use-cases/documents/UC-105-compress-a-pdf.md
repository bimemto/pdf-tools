# UC-105: Compress a file

## Metadata
- **ID:** UC-105
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor

## Trigger
Opens Compress

## Preconditions
- The document is at most 100 MB

## Main Flow
1. The visitor selects a file
2. The visitor chooses high, medium or low compression
3. The system makes a smaller copy
4. The system shows the old and new size
5. The visitor downloads it

## Alternative Flows
- **3a. Already small:** if the result is not smaller, the original is returned and the visitor is told

## Exceptions
- **E1. File too large:** a file over 100 MB is refused before processing, with the limit named
- **E2. Unreadable file:** a damaged or wrong-type file is refused with a message; other selected files stay

## Postconditions
- The result is no larger than the original

## Acceptance Criteria
### AC-1: Smaller file
Given: a PDF with a 300 dpi photo
When: the visitor compresses it at high
Then: the result is smaller than the original
And: both sizes are shown

### AC-2: Already small
Given: a text-only PDF that cannot shrink
When: the visitor compresses it
Then: the result has the size of the original and a message says so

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

## Dependencies
- **Upstream UC:** none
- **Downstream UC:** none
- **External Systems:** PDF, image and video compression engines

## Notes
Applies to PDF, images and video.

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation. Spec not yet reviewed by a second person.
