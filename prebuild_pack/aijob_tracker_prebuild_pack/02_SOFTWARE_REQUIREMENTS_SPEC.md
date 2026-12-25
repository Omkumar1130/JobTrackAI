# 02 — Software Requirements Specification (SRS)

## 1. System context

A single-user-focused web application with tenant isolation at the user/account level. The frontend calls a versioned Express API. The API owns authorization, validation, persistence, queue scheduling, and integrations. Workers perform long-running tasks without holding open HTTP requests.

## 2. Functional requirements

### Authentication and accounts
- `FR-AUTH-01`: Every protected API request must resolve to an authenticated user identity.
- `FR-AUTH-02`: All user-owned records must be scoped to the authenticated subject on the server; client-supplied `user_id` is never trusted.
- `FR-AUTH-03`: A user can disconnect an integration and request deletion of its tokens and imported data.

### Job discovery
- `FR-JOB-01`: Support manual job creation and authorized source imports.
- `FR-JOB-02`: Normalize title, company, location, work mode, description, apply URL, source, external ID, and source timestamps where available.
- `FR-JOB-03`: Deduplicate primarily by `(source_id, external_id)`, secondarily by normalized canonical URL and a reviewable company/title/location heuristic.
- `FR-JOB-04`: Preserve source and last-seen metadata and handle closed/unavailable jobs without silently deleting user history.
- `FR-JOB-05`: Saving or importing a job must not imply an application was submitted.
- `FR-JOB-06`: After ingesting a listing, enqueue an extraction task that records explicit interview-round evidence separately from generic AI suggestions; expose extraction status and allow the user to accept/dismiss suggestions.

### Application lifecycle and pipeline
- `FR-APP-01`: A user can create an application only through explicit user intent: Mark as Applied or manual application creation.
- `FR-APP-02`: Mark as Applied is idempotent for an already-active matching application and must not create duplicates on double-click/retry.
- `FR-APP-03`: Application creation snapshots company, title, URLs, and other fields needed to preserve history.
- `FR-APP-04`: Generate pipeline stages from a user template or from explicitly extracted rounds; AI-inferred stages must be labeled as suggestions.
- `FR-APP-05`: A user can add, rename, reorder, skip, complete, or reschedule stages.
- `FR-APP-06`: Only one stage per application may be the current stage at any moment; enforce this invariant in a transaction/service layer.
- `FR-APP-07`: Every transition records actor, timestamp, old state, new state, and reason/source.
- `FR-APP-08`: The high-level application status and the detailed stage status must remain consistent.

### Resume analysis
- `FR-AI-01`: Accept only configured file types and size limits; store files in private storage.
- `FR-AI-02`: Extract text server-side, record parser status, and allow users to delete uploaded files and derived text.
- `FR-AI-03`: Analyze a chosen resume against a selected job description and return structured output validated against a JSON schema.
- `FR-AI-04`: Show score, matched evidence, missing/weak skills, and actionable suggestions; do not fabricate skills absent from the resume.
- `FR-AI-05`: Record provider/model/version and failure status, but do not log full resume contents or API secrets.

### Email intelligence
- `FR-EMAIL-01`: Email sync must remain disabled until the user completes OAuth consent.
- `FR-EMAIL-02`: Prefer a user-selected folder/label, sender filters, and limited date window; never scan all content by default.
- `FR-EMAIL-03`: Process new messages incrementally and idempotently by provider/message ID.
- `FR-EMAIL-04`: Classify supported categories: application confirmation, assessment invitation, interview invitation, next-round update, rejection, offer, generic update, unrelated, and unknown.
- `FR-EMAIL-05`: Match messages to applications using multiple features and store the match confidence and evidence.
- `FR-EMAIL-06`: Ambiguous or low-confidence cases go to user review; automated status changes must be configurable and reversible.
- `FR-EMAIL-07`: Store the minimum evidence required to support a user-visible event; full message body retention is off by default.
- `FR-EMAIL-08`: Expose sync status, last sync time, errors, disconnect, and delete-derived-data actions.

### Reminders and notifications
- `FR-NOTIFY-01`: Users can create, edit, dismiss, and complete reminders for follow-ups, application deadlines, and interview dates.
- `FR-NOTIFY-02`: Store times as UTC instants and render in the user's configured time zone.
- `FR-NOTIFY-03`: Repeated worker execution must not send duplicate notifications for the same scheduled event.

## 3. Non-functional requirements

- Security: HTTPS; strong session/token validation; least-privilege OAuth; secrets outside source control; user-level access checks on all objects.
- Privacy: explicit consent, limited scope, retention/deletion controls, minimal email data storage, no cross-user leakage.
- Reliability: idempotent sync and event processing; retry with bounded exponential backoff; dead-letter or failed-job view for persistent failures.
- Observability: structured logs, correlation IDs, job metrics, sync health, and redaction of sensitive data.
- Performance targets (initial targets to validate): common API reads p95 under 500 ms excluding external providers; long tasks return a job ID and complete asynchronously.
- Accessibility: keyboard-operable controls, semantic labels, visible focus, sufficient contrast, accessible status messages.
- Maintainability: typed request/response schemas, migrations, provider adapters, service/repository boundaries, and testable AI output schemas.
- Portability: environment-based configuration and repeatable database migrations.

## 4. Business invariants

1. `job_posting != application`.
2. Only explicit user action can create an application, unless a future import workflow clearly asks the user to import existing applications.
3. Email events must never be applied to a job based on company-name similarity alone when stronger evidence is missing.
4. AI-proposed rounds are not company-confirmed rounds.
5. An email event may not regress an application from `offer` to `interviewing` without an explicit correction path.
6. User changes and automated changes are auditable and reversible.

## 5. API error envelope

All errors use a consistent shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "requestId": "req_...",
    "details": [{"field": "appliedAt", "reason": "Must be an ISO-8601 timestamp."}]
  }
}
```

Do not return stack traces, SQL errors, token contents, model prompts containing private data, or mailbox bodies to clients.
