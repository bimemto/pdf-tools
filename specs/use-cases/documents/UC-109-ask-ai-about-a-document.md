# UC-109: Summarize, question or translate a document

## Metadata
- **ID:** UC-109
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor

## Trigger
Opens Summarize or Translate

## Preconditions
- The document is at most 100 MB
- The owner has set an AI key

## Main Flow
1. The visitor selects a PDF
2. The system says the text will be sent to the AI provider
3. The visitor asks for a summary
4. The system shows the summary

## Alternative Flows
- **3a. Question:** the visitor asks a question and receives an answer based on the document
- **3b. Translate:** the visitor chooses a language and receives the translated text

## Exceptions
- **E1. File too large:** a file over 100 MB is refused before processing, with the limit named
- **E2. Unreadable file:** a damaged or wrong-type file is refused with a message; other selected files stay
- **E3. No AI key:** the tool says it needs a key and sends nothing
- **E4. No text:** a scan without text is refused with a link to OCR

## Postconditions
- The visitor has the answer; the document is not kept

## Acceptance Criteria
### AC-1: Summary
Given: a PDF with text and a valid key
When: the visitor asks for a summary
Then: a summary is shown

### AC-2: Question
Given: the same PDF
When: the visitor asks a question
Then: an answer is shown

### AC-3: Translate
Given: the same PDF and the language Vietnamese
When: the visitor translates
Then: the translated text is shown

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

### AC-6: No AI key
Given: no key is set
When: the visitor submits a PDF
Then: a message says a key is needed
And: nothing is sent to the provider

### AC-7: No text
Given: an image-only PDF
When: the visitor asks for a summary
Then: a message suggests OCR

### AC-8: Consent before sending
Given: a PDF chosen on Summarize or Translate
When: the consent box is not ticked, in the page or in a direct request to the server
Then: the request is refused and nothing is sent to the AI providers

### AC-9: AI output is labelled
Given: an answer or translation
When: it is shown
Then: a label under it says it was created by PaperKit AI and may contain mistakes

## Dependencies
- **Upstream UC:** UC-108
- **Downstream UC:** none
- **External Systems:** AI provider: Thothan (Appota), Responses API, agent `inbox` by default

## Notes
Translation returns text, not the original layout. Open question: is layout-preserving translation needed?

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation; AC-1 to AC-3 not yet run against the live AI service. Spec not yet reviewed by a second person.
- v3 (2026-12-12, bimemto): AI provider changed from Anthropic to Thothan (Appota) at the user's request. Requests ask the provider not to store the document (store: false). A summary is written in the page language; a question is answered in its own language. AC-1 to AC-3 pass against the live service.
- v4 (2026-12-12, bimemto): the feature is shown as "PaperKit AI"; the providers (Appota/Thothan, OpenRouter, OpenAI, with zero data retention per Appota) are named on the Privacy page. Consent box and AI label added for the Personal Data Protection Law and the AI Law.
- v5 (2026-12-12, bimemto): the Privacy page no longer names Appota/Thothan; it says PaperKit AI uses outside AI providers and names OpenRouter (United States) and OpenAI.
