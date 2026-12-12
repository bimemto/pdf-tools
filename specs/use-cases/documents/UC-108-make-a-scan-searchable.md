# UC-108: Make a scan searchable

## Metadata
- **ID:** UC-108
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor

## Trigger
Opens OCR

## Preconditions
- The document is at most 100 MB

## Main Flow
1. The visitor selects a scanned PDF or image
2. The visitor chooses the document language
3. The system recognizes the text
4. The visitor downloads a searchable PDF

## Alternative Flows
- **4a. Text only:** the visitor receives a text file instead

## Exceptions
- **E1. File too large:** a file over 100 MB is refused before processing, with the limit named
- **E2. Unreadable file:** a damaged or wrong-type file is refused with a message; other selected files stay
- **E3. Language unavailable:** a language that is not installed is refused with a message

## Postconditions
- The text can be selected and searched

## Acceptance Criteria
### AC-1: Searchable PDF
Given: an image-only PDF showing "INVOICE 42"
When: the visitor runs OCR in English
Then: the text of the result contains "INVOICE 42"

### AC-2: Text only
Given: the same PDF
When: the visitor chooses text
Then: the text file contains "INVOICE 42"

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

### AC-5: Language unavailable
Given: a language that is not installed
When: the visitor submits it
Then: a message says the language is unavailable

## Dependencies
- **Upstream UC:** none
- **Downstream UC:** UC-109
- **External Systems:** text recognition engine

## Notes
~~Open question: which languages beyond English and Vietnamese are needed?~~ Answered 2026-12-12: the 25 site languages (UC-131).

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation. Spec not yet reviewed by a second person.
- v3 (2026-12-12, bimemto): 25 recognition languages
