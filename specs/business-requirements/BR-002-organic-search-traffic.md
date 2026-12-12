# BR-002: Visitors find each tool through search

## Metadata
- **ID:** BR-002
- **Status:** in-progress
- **Owner:** bimemto
- **Stakeholders:** bimemto
- **Target Quarter:** 2026-Q4

## Background
The reference product gives each search intent ("merge pdf", "jpg to pdf") its own landing page that contains the working tool. Observed 2026-12-11: one H1, self-canonical, language alternates, social tags, FAQ and breadcrumb structured data, about 150 internal links per page, and a sitemap index split by content type.

## Goal
Every in-scope tool has its own indexable landing page containing the working tool and original copy.

## Success Metrics
- Tools with an indexable landing page: from 0 → 100%, measured via the automated test run, baseline 2026-12
- Duplicate titles or descriptions: 0, measured via the automated test run, baseline 2026-12

## In Scope
- Landing page per tool, hub pages per category, metadata, structured data, sitemaps, robots file

## Out of Scope
- Ratings, reviews, user counts or certifications that the app does not have
- Copying the reference product's wording

## Related Use Cases
- UC-130

## Constraints
- **Technical:** page content is present in the first HTML response
- **Regulatory:** structured data describes only true, visible content
- **Timeline:** none

## Open Questions
- [ ] Which production domain will be used?
- [x] Which languages come after English? All 25 of the reference product (2026-12-12, user). See UC-131.

## History
- v1 (2026-12-11, bimemto): initial
- v2 (2026-12-12, bimemto): 25 languages decided; UC-131 added
