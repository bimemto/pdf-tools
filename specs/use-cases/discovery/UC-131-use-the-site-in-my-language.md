# UC-131: Use the site in my language

## Metadata
- **ID:** UC-131
- **Bounded Context:** Discovery
- **Related BR:** BR-002
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-12

## Actor
Visitor; search engine crawler (system actor)

## Trigger
Opens a page in one of the 25 languages, from a search result or the language list

## Preconditions
- The page exists in English

## Main Flow
1. The visitor opens a page in their language, such as /vi/merge-pdf
2. The system returns the same page as in English, with all text in that language
3. The visitor uses the tool; its buttons, messages and errors are in that language
4. The visitor can switch to any other language from the footer and lands on the same page

## Alternative Flows
- **1a. Crawler:** every page lists all 25 language versions and the English default, and each language has its own sitemap
- **2a. Right-to-left language:** Arabic and Hebrew pages are laid out right to left; PDF pages in the editor keep their own layout
- **3a. Text recognition and translation:** the document language and the translation target default to the page language

## Exceptions
- **E1. Unknown address under a language:** returns status 404 in that language
- **E2. Added text in a script the editor cannot draw:** Chinese, Japanese, Korean, Thai, Arabic and Hebrew text in the editor is refused with a message, not drawn wrong

## Postconditions
- The visitor has used the tool without leaving their language

## Acceptance Criteria
### AC-1: Language alternates
Given: any page in any language
When: it is requested
Then: it links all 25 language versions and an x-default, each of which exists, and the link for its own language is itself

### AC-2: Language and direction declared
Given: an Arabic, Hebrew, Vietnamese and English page
When: they are requested
Then: each declares its language, and only Arabic and Hebrew declare right-to-left

### AC-3: Complete translations within search limits
Given: the 24 translations
When: they are checked
Then: every string is translated with the same placeholders, every title is ≤ 60 characters and every description ≤ 160, both unique within the language

### AC-4: Defaults follow the page language
Given: the Japanese OCR page and the German Translate page
When: they are opened
Then: OCR offers 25 languages with Japanese chosen, and Translate proposes Deutsch

### AC-5: Errors in the visitor's language
Given: a Vietnamese page
When: the server refuses a file
Then: the message is in Vietnamese

### AC-6: Unsupported script in the editor
Given: added text in Japanese or Arabic
When: the visitor downloads
Then: a message says the text cannot be added, and no file is produced

## Dependencies
- **Upstream UCs:** UC-130
- **Downstream UCs:** UC-100, UC-108, UC-109
- **External Systems:** none

## Notes
Language list taken from the reference product on 2026-12-12: ar cs de el en es fr he hr hu id it ja ko nl pl pt ro sk th tr uk vi zh zh-tw. URLs keep the English slug under a language prefix, as the reference does.
Translations were machine-written by an AI model and have not been reviewed by native speakers. Open question: who reviews them before launch?
Open question: is drawing Chinese, Japanese, Korean, Thai, Arabic and Hebrew text in the editor needed? It needs large fonts and text shaping.

## History
- v1 (2026-12-12, bimemto): initial, implemented the same day at the user's request. Spec not yet reviewed by a second person.
