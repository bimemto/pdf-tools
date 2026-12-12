# UC-110: Share a public server fairly

## Metadata
- **ID:** UC-110
- **Bounded Context:** Documents
- **Related BR:** BR-001
- **Status:** implemented
- **Owner:** bimemto
- **Last updated:** 2026-12-12

## Actor
Visitor using a server-side tool

## Trigger
Sends a file to a server-side tool

## Preconditions
- The app is reachable from the internet behind the HTTPS proxy

## Main Flow
1. The visitor sends a file
2. The system counts the request against the visitor's limits and processes it

## Alternative Flows
- **2a. AI tool:** the request also counts against the visitor's hourly AI limit

## Exceptions
- **E1. Too many requests:** over 30 jobs in 10 minutes, or over 5 AI requests in a day from one browser or 30 from one connection, is refused with the number of minutes to wait
- **E2. Server busy:** with 6 uploads already in progress the request is refused, asking to try again in a minute

## Postconditions
- One visitor cannot use up the server's memory or the owner's AI credit

## Acceptance Criteria
### AC-1: Job limit
Given: a visitor who has run 30 jobs in the last 10 minutes
When: they send another
Then: it is refused with status 429 and a wait time in minutes

### AC-2: AI limit
Given: a browser that has made 5 AI requests in the last 24 hours, or a connection that has made 30
When: they make another
Then: it is refused with status 429, and nothing is sent to the AI provider

### AC-3: Uploads in progress
Given: 6 uploads in progress
When: another arrives
Then: it is refused with status 503

### AC-4: Failed requests are not counted
Given: a browser with 1 AI request left today
When: a request is refused or fails (wrong file, AI service error)
Then: it still has 1 request left

### AC-5: Remaining uses are shown
Given: a successful AI request
When: the answer appears
Then: the page says how many free AI requests are left today

## Dependencies
- **Upstream UCs:** none
- **Downstream UCs:** UC-105 – UC-109
- **External Systems:** HTTPS reverse proxy

## Notes
Limits are settings (JOBS_PER_10_MIN, AI_PER_DAY, AI_PER_IP_DAY, MAX_UPLOADS); the numbers above are defaults chosen by the developer, not the business. Open question: are they right for the expected traffic?
Counters live in memory, so they reset when the app restarts and do not cover several app instances.

## History
- v1 (2026-12-12, bimemto): initial, implemented the same day. Spec not yet reviewed by a second person.
- v2 (2026-12-12, bimemto): AI limit is 5 free uses a day per browser (30 per connection), decided by the user for launch; paid plans to follow once a household business is registered
