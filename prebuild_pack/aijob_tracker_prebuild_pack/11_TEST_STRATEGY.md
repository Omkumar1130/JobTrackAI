# 11 — Test Strategy and Quality Gates

## 1. Test pyramid

- Unit tests: normalization, duplicate keys, state transitions, confidence thresholds, time-zone parsing, text sanitization, score rubric.
- Integration tests: repository queries, MySQL transactions, source adapters with fixture payloads, OAuth callback validation, queue retries.
- Contract tests: OpenAPI request/response schemas and provider adapter types.
- End-to-end tests: discover → save → open external site → mark applied → edit pipeline → receive fixture email → review/accept event → undo.
- Security tests: cross-user IDOR, token leakage, malicious uploads, SSRF, prompt injection, rate limiting, OAuth CSRF/state mismatch.
- AI evaluation: labeled email categories, application matching, resume evidence precision, schema validity, unsupported-claim rate.

## 2. Critical test cases

### Job ingestion
- Same source ID/external ID delivered twice creates one posting.
- Same job under a changed URL does not merge incorrectly without evidence.
- Invalid URL, malformed payload, invalid timestamp and oversized description are handled safely.
- Closed/unavailable listings do not erase application history.
- A user cannot read another user's private source configuration.

### Application lifecycle
- Importing or saving a posting creates zero applications.
- Open job link creates no database application.
- Mark as Applied creates one application and the expected stage snapshot.
- Double click/retry creates no duplicate application.
- Per-job stages can diverge from the user's default template.
- Completing a stage and advancing is transactional; only one current stage remains.
- A template edit does not silently mutate existing application stages.

### Email processing
- OAuth callback rejects incorrect/missing state.
- Provider message replay is idempotent.
- An ambiguous email with two plausible matching applications goes to review.
- A generic positive email does not become `offer` or `next_round` without explicit evidence.
- Rejection/offer auto-update is disabled unless the user opted in.
- A manual state update conflict is surfaced instead of silently overwritten.
- Disconnect prevents further mailbox sync and removes stored token material.
- Provider cursor expiry/reconnect triggers safe bounded resync without duplicate events.

### Resume/AI analysis
- Wrong extension with non-PDF contents is rejected.
- Oversized, empty, encrypted or malformed PDFs fail with a user-actionable code.
- Invalid model JSON is rejected/retried with a bounded policy.
- Every matched skill has evidence; missing skill is stated as “not found in the provided text.”
- Resume content never appears in standard application logs.
- Provider timeout/fallback and usage limits work.

### Authorization and deletion
- Every endpoint rejects cross-user application, stage, resume, reminder, source, and email-event access.
- Deleting a resume removes it from active lists and removes derived data according to policy.
- Deleting/disconnecting mailbox does not leave reusable refresh-token references.
- Export/delete requests cover all relevant tables and object storage.

## 3. AI test dataset and metrics

Create a versioned, access-controlled sample set. For email: positive/negative/ambiguous examples for every category, multiple providers, short and long messages, forwarded threads, changed employer names, and timezone variants. For resumes: varied PDF layouts, one-column/two-column, missing text, multiple projects, role changes, and noisy extraction.

Metrics to monitor:
- email classification precision and recall by category
- application-match precision (prioritize precision for consequential updates)
- auto-update false-positive rate
- evidence-supported skill precision
- malformed structured response rate
- cost and latency per analysis
- fraction of results routed to review

## 4. CI quality gates

- Type-check and lint pass.
- Unit/integration tests pass on a disposable MySQL service.
- SQL migrations apply from an empty database and roll forward on a prior schema.
- API contract checks pass.
- Secret scanning and dependency scan pass.
- Build artifacts do not contain `.env` secrets.
- AI prompt/schema version change runs the evaluation subset before merge.
