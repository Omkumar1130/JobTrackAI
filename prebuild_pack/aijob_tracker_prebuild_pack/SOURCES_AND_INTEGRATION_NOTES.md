# Sources and Integration Notes

This file lists official technical starting points checked while drafting the architecture. Verify the live documentation, provider terms, scope rules, quotas and required reviews again during implementation because providers can change them.

## Job source adapters

- **Greenhouse Job Board API:** https://docs.greenhouse.io/job-board.html
  - Public GET endpoints can expose a company's published jobs without authentication when the board token is known. This is a good first adapter for supported career pages.
  - Do not confuse public listing access with authenticated application-submission endpoints; the MVP should link to the employer's apply flow rather than submit applications.
- **Lever developer documentation:** https://hire.lever.co/developer/documentation
  - Distinguishes the public Postings API/feed use case from authenticated Lever data APIs. Prefer the published postings interface for public job discovery.
- **Lever feed use case:** https://hire.lever.co/developer/usecases
- **Ashby public Job Postings API:** https://developers.ashbyhq.com/docs/public-job-posting-api
  - Can return current published postings for a specific job-board name.

Suggested adapter order: source-specific public job board API → permitted feed → manual form/CSV. Store provider, board identity, external ID, source URL and `last_seen_at` so entries remain explainable.

## Gmail

- **Gmail scopes:** https://developers.google.com/workspace/gmail/api/auth/scopes
  - Select the narrowest scope that can meet the chosen feature. Google identifies sensitive/restricted scopes and notes that restricted-scope server-side storage/transmission can entail a security assessment.
- **List messages:** https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/list
  - Search queries can constrain the result set; listing gives message IDs/thread IDs and message details are fetched separately.
- **Gmail API guide / push notifications:** https://developers.google.com/workspace/gmail/api/guides
- **Gmail watch:** https://developers.google.com/workspace/gmail/api/reference/rest/v1/users/watch
  - Watch notifications use Pub/Sub and must be operated as a renewable, idempotent integration. Polling/incremental sync can be a simpler first implementation.

## Microsoft Graph

- **Message delta query:** https://learn.microsoft.com/en-us/graph/api/message-delta?view=graph-rest-1.0
- **Delta query overview:** https://learn.microsoft.com/en-us/graph/delta-query-messages
  - Delta query retrieves changes incrementally for a folder. Preserve the returned next/delta link exactly and handle cursor invalidation. Use delegated permissions appropriate to the user's mailbox and the fields the feature actually needs.

## Implementation guidance

1. Keep provider-specific payload handling in adapters; business logic uses normalized records.
2. Add contract fixtures from permitted sample payloads and tests for missing fields.
3. Re-check API terms and quotas before turning on scheduled sync.
4. Job listing APIs are not guaranteed to expose complete selection/interview rounds; rounds found via AI remain suggestions unless the source explicitly states them.
5. Gmail/Outlook access is a privacy-sensitive product feature; present clear consent and disconnect/delete controls before launch.
