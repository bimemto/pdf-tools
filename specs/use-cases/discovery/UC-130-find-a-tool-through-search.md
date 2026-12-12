# UC-130: Find and use a tool from a search engine

## Metadata
- **ID:** UC-130
- **Bounded Context:** Discovery
- **Related BR:** BR-002
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-11

## Actor
Visitor; search engine crawler (system actor)

## Trigger
Requests a tool page

## Preconditions
- The tool is in scope of BR-001

## Main Flow
1. The visitor opens a result such as "merge pdf"
2. The system returns a page with the tool, steps, benefits, questions and related tools
3. The visitor uses the tool on that page

## Alternative Flows
- **1a. Crawler:** the crawler reads the robots file, the sitemap index and the sitemaps, then every page
- **1b. Hub:** the visitor opens a category page and picks a tool

## Exceptions
- **E1. Unknown address:** a page that does not exist returns status 404 with links to the tools

## Postconditions
- The visitor has used the tool without another navigation

## Acceptance Criteria
### AC-1: Page content without scripts
Given: any tool address
When: it is requested
Then: the first HTML response has exactly one H1, the steps, the questions and the upload control

### AC-2: Unique metadata
Given: all landing pages
When: titles and descriptions are compared
Then: none repeats
And: titles are 60 characters or fewer and descriptions 160 or fewer

### AC-3: Canonical and social tags
Given: any landing page
When: its head is read
Then: canonical is its own absolute address
And: social title, description, address and image are present

### AC-4: Structured data matches the page
Given: any landing page
When: its structured data is read
Then: it has the application, breadcrumb and question types
And: each question is visible on the page
And: there is no rating

### AC-5: Sitemaps
Given: the robots file
When: the crawler follows it
Then: the sitemap index lists the sitemaps
And: every indexable page is listed once and returns 200

### AC-6: Hub
Given: the category page
When: it is opened
Then: it links to every tool in the category

### AC-7: Unknown address
Given: the address /nope
When: it is requested
Then: the status is 404 and the page links to the tools

## Dependencies
- **Upstream UC:** none
- **Downstream UC:** UC-100 to UC-109
- **External Systems:** search engines

## Notes
Language alternates: see UC-131. Ratings are excluded because the app has no reviews.

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-11, bimemto): first implementation. Spec not yet reviewed by a second person.
- v3 (2026-12-12, bimemto): sitemaps are now one per language (see UC-131)
