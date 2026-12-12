# UC-106: Protect or unlock a PDF

## Metadata
- **ID:** UC-106
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor

## Trigger
Opens Protect or Unlock

## Preconditions
- The document is at most 100 MB

## Main Flow
1. The visitor selects a PDF
2. The visitor enters a password twice
3. The system encrypts the PDF with 256-bit AES
4. The visitor downloads it

## Alternative Flows
- **2a. Unlock:** the visitor enters the current password and receives a copy without one

## Exceptions
- **E1. File too large:** a file over 100 MB is refused before processing, with the limit named
- **E2. Unreadable file:** a damaged or wrong-type file is refused with a message; other selected files stay
- **E3. Wrong password:** unlocking is refused with a message
- **E4. Passwords differ:** protection does not start

## Postconditions
- The PDF needs, or no longer needs, a password to open

## Acceptance Criteria
### AC-1: Protect
Given: an open PDF and password "s3cret"
When: the visitor protects it
Then: the result opens only with "s3cret"

### AC-2: Unlock
Given: a PDF locked with "s3cret"
When: the visitor enters "s3cret"
Then: the result opens without a password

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

### AC-5: Wrong password
Given: a PDF locked with "s3cret"
When: the visitor enters "nope"
Then: a message says the password is wrong
And: no file is returned

### AC-6: Passwords differ
Given: two different entries
When: the visitor selects protect
Then: a message says they differ

## Dependencies
- **Upstream UC:** none
- **Downstream UC:** none
- **External Systems:** PDF encryption engine

## Notes
Passwords are never logged. Passwords are never guessed or bypassed (BR-001).

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation. Spec not yet reviewed by a second person.
