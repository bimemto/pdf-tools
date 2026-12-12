# UC-107: Convert a file to another format

## Metadata
- **ID:** UC-107
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor

## Trigger
Opens a conversion page such as "JPG to PDF"

## Preconditions
- The document is at most 100 MB
- The conversion engine is available

## Main Flow
1. The visitor selects a file of the accepted type
2. The visitor starts the conversion
3. The system converts it
4. The visitor downloads the result

## Alternative Flows
- **1a. Several images to PDF:** the images become one PDF, one image per page
- **3a. Several pages to images:** the images are returned in a ZIP

## Exceptions
- **E1. File too large:** a file over 100 MB is refused before processing, with the limit named
- **E2. Unreadable file:** a damaged or wrong-type file is refused with a message; other selected files stay
- **E3. Wrong type:** a file type the tool does not accept is refused, with the accepted types named
- **E4. Takes too long:** a conversion over 300 s is stopped with a message
- **E5. Engine missing:** the tool says it is unavailable and why

## Postconditions
- The visitor has the file in the new format; no copy stays on the server

## Acceptance Criteria
### AC-1: Office to PDF
Given: a DOCX with the text "Hello"
When: the visitor converts it to PDF
Then: the PDF text contains "Hello"

### AC-2: Several images to PDF
Given: two JPGs
When: the visitor converts them
Then: the PDF has 2 pages

### AC-3: Several pages to images
Given: a 3-page PDF
When: the visitor converts it to JPG
Then: the ZIP has 3 JPGs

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

### AC-6: Wrong type
Given: a PNG on the Word to PDF page
When: the visitor submits it
Then: a message names the accepted types

### AC-7: Takes too long
Given: a conversion that runs over 300 s
When: the limit passes
Then: the conversion stops and a message says so

### AC-8: Engine missing
Given: an engine that is not installed
When: the visitor submits a file
Then: a message says the tool is unavailable

### AC-9: No files kept
Given: any finished or failed conversion
When: the response ends
Then: no uploaded or result file remains on the server

## Dependencies
- **Upstream UC:** none
- **Downstream UC:** none
- **External Systems:** office, image, ebook and media conversion engines

## Notes
PDF to Word, Excel and PowerPoint are best effort: complex layouts change. Open question: is that quality sufficient?

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation; XPS conversion has no automated sample. Spec not yet reviewed by a second person.
