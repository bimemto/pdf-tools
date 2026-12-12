# Entity Model — Discovery Context

> Business nouns only: meaning, states, relationships. Not an ERD (no indexes, datatypes, foreign keys).

## Landing page
- **Represents:** the public page for one Tool, matching one search intent
- **Has one:** Tool
- **Has many:** Question
- **Rules:** unique title and description; one canonical address

## Hub page
- **Represents:** a list of the tools in one category
- **Has many:** Landing page

## Question
- **Represents:** a question and answer shown on a Landing page
- **Rules:** structured data contains only questions visible on the page

## History
- v1 (2026-12-11, bimemto): initial
