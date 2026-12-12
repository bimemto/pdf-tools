# UC-101: Sign a PDF

## Metadata
- **ID:** UC-101
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor

## Trigger
Selects Sign in the editor

## Preconditions
- The document is at most 100 MB
- The PDF is open in the editor

## Main Flow
1. The visitor draws a signature
2. The visitor places and resizes it on a page
3. The visitor downloads the signed PDF

## Alternative Flows
- **1a. Type:** the visitor types a name shown in a handwriting style
- **1b. Upload:** the visitor uses an image of a signature

## Exceptions
- **E1. Empty signature:** the signature cannot be added while it is empty

## Postconditions
- The PDF shows the signature on the chosen page

## Acceptance Criteria
### AC-1: Draw
Given: the signature dialog
When: the visitor draws, adds and downloads
Then: the downloaded page contains the signature image

### AC-2: Type
Given: the signature dialog
When: the visitor types "Ann Lee" and adds it
Then: a signature reading "Ann Lee" is on the page

### AC-3: Upload
Given: a PNG of a signature
When: the visitor uploads and adds it
Then: the image is on the page

### AC-4: Empty signature
Given: an empty dialog
When: the visitor selects add
Then: nothing is added and the dialog stays open

## Dependencies
- **Upstream UC:** UC-100
- **Downstream UC:** none
- **External Systems:** none

## Notes
This is a visual signature, not a certificate-based digital signature. Open question: are certificate signatures needed?

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation. Spec not yet reviewed by a second person.
