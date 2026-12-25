# 06 — REST API Contract

Base path: `/api/v1` · JSON over HTTPS · Clerk-authenticated requests · Server derives user identity from the validated token.

For tenant isolation, every posting in the starter schema is attached to a source. The manual-job endpoint should automatically find/create the authenticated user's `manual` source; clients do not supply a trusted source owner or `user_id`. Disable/ disconnect a source rather than hard-deleting its row, so job/application provenance remains intact.

## 1. Shared conventions

- All timestamps are ISO 8601; API instants are UTC (for example `2026-10-11T12:30:00Z`). UI renders in the user's saved time zone.
- Lists use `limit` and `cursor` (or a consistent page/limit strategy). Do not mix pagination styles in the same API.
- Mutating endpoints accept an `Idempotency-Key` where retries can create duplicate actions.
- Validate bodies and query parameters using a schema library such as Zod.
- Return a request ID in errors and logs.

## 2. Jobs and sources

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/jobs` | Search/filter normalized listings |
| `POST` | `/jobs` | Manually create a job |
| `GET` | `/jobs/:jobId` | Read job details/source metadata |
| `GET` | `/jobs/:jobId/round-suggestions` | Read extracted rounds and AI-suggested rounds with evidence/provenance |
| `POST` | `/jobs/:jobId/refresh-round-suggestions` | Enqueue round extraction for changed source content |
| `PATCH` | `/jobs/:jobId/round-suggestions/:suggestionId` | Accept or dismiss a suggested stage |
| `POST` | `/jobs/:jobId/save` | Save/bookmark a job |
| `DELETE` | `/jobs/:jobId/save` | Unsave a job |
| `POST` | `/jobs/:jobId/dismiss` | Dismiss from discovery |
| `POST` | `/jobs/:jobId/mark-applied` | Explicitly create application and initial pipeline |
| `GET` | `/sources` | List user's source connectors |
| `POST` | `/sources` | Configure an approved source |
| `POST` | `/sources/:sourceId/sync` | Enqueue sync; return task ID |
| `PATCH` | `/sources/:sourceId` | Enable/disable or update non-secret config |
| `DELETE` | `/sources/:sourceId` | Disable source and remove secrets while retaining provenance/history |

Example `POST /jobs/:jobId/mark-applied` body:

```json
{
  "appliedAt": "2026-10-11T11:00:00Z",
  "appliedVia": "career_site",
  "pipelineTemplateId": "uuid-or-null",
  "acceptExplicitlyExtractedRounds": true,
  "idempotencyKey": "client-generated-unique-value"
}
```

Response `201 Created` (or `200 OK` for a safe idempotent replay):

```json
{
  "application": {
    "id": "application-uuid",
    "jobPostingId": "job-uuid",
    "companyName": "Example Co",
    "title": "Software Engineer Intern",
    "appliedAt": "2026-10-11T11:00:00Z",
    "status": "applied"
  },
  "stages": [
    {"id":"stage-uuid-1","title":"Application submitted","status":"completed","provenance":"manual","isCurrent":false},
    {"id":"stage-uuid-2","title":"Recruiter screening","status":"in_progress","provenance":"template","isCurrent":true},
    {"id":"stage-uuid-3","title":"Online assessment","status":"not_started","provenance":"template","isCurrent":false}
  ],
  "pipelineNotice": "Template suggestions; verify against the employer's process."
}
```

## 3. Applications and stages

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/applications` | Filter by status, company, role, date, current stage |
| `POST` | `/applications` | Manually record an existing application |
| `GET` | `/applications/:applicationId` | Details, stages, email events, audit history |
| `PATCH` | `/applications/:applicationId` | Edit notes, status, applied date, source |
| `POST` | `/applications/:applicationId/stages` | Add a custom stage |
| `PATCH` | `/applications/:applicationId/stages/:stageId` | Update stage state/date/title/order |
| `POST` | `/applications/:applicationId/stages/:stageId/complete` | Complete current stage and advance optionally |
| `POST` | `/applications/:applicationId/undo-last-change` | Undo latest eligible change after permission/consistency checks |
| `GET` | `/applications/:applicationId/history` | Read audit history |

Stage update body example:

```json
{
  "status": "completed",
  "completedAt": "2026-10-11T12:30:00Z",
  "advanceToNext": true,
  "changeReason": "Finished technical interview"
}
```

Use a database transaction to complete the current stage and, if requested, activate the next stage. Never rely only on the browser to enforce stage ordering.

## 4. Pipeline templates

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/pipeline-templates` | List templates |
| `POST` | `/pipeline-templates` | Create template with ordered stages |
| `PATCH` | `/pipeline-templates/:templateId` | Update template |
| `DELETE` | `/pipeline-templates/:templateId` | Delete template; existing application stages remain as snapshots |

## 5. Resume and analysis

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/resumes` | Multipart upload to private storage; return parse task ID |
| `GET` | `/resumes` | List active resumes |
| `DELETE` | `/resumes/:resumeId` | Delete file and derived data according to retention policy |
| `POST` | `/resume-analyses` | Start an analysis of `resumeId` against `jobPostingId` or `applicationId` |
| `GET` | `/resume-analyses/:analysisId` | Read queued/running/succeeded/failed result |

Analysis requests should be async. Validate file size/type before storing, then parse/score in a worker. Never accept the client's claimed resume text as authoritative if the workflow is meant to analyze the uploaded file.

## 6. Email integration and events

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/integrations/email` | Read connected providers and sync status |
| `GET` | `/integrations/gmail/connect` | Start Gmail OAuth flow |
| `GET` | `/integrations/gmail/callback` | Handle OAuth callback with state validation |
| `GET` | `/integrations/microsoft/connect` | Start Microsoft OAuth flow |
| `GET` | `/integrations/microsoft/callback` | Handle OAuth callback |
| `POST` | `/integrations/email/:connectionId/sync` | Enqueue incremental sync |
| `PATCH` | `/integrations/email/:connectionId/preferences` | Set label/folder, date window, auto-update preference |
| `DELETE` | `/integrations/email/:connectionId` | Revoke/disconnect and purge tokens |
| `GET` | `/email-events` | Review queue and history |
| `POST` | `/email-events/:eventId/accept` | Accept suggested match/update |
| `POST` | `/email-events/:eventId/ignore` | Ignore event |
| `POST` | `/email-events/:eventId/rematch` | Re-run matching with user-selected application |

OAuth callbacks must validate `state`, bind the callback to the initiating user/session, exchange codes only on the server, and store token material in a secret store. Do not expose access or refresh tokens to the browser.

## 7. Reminders and background tasks

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/reminders` | List reminders |
| `POST` | `/reminders` | Create reminder |
| `PATCH` | `/reminders/:reminderId` | Edit/dismiss/complete reminder |
| `GET` | `/tasks/:taskId` | Read status of an async source sync, parse, or analysis job |

## 8. Authorization rules

- Query and mutate user-owned resources using the verified authenticated subject mapped to `users.id`.
- Check ownership of both parent and child objects: a valid stage ID is not sufficient unless its application belongs to the requester.
- Verify ownership on email events, resume records, source configs, reminders, and task status endpoints.
- Rate limit OAuth start/callback, upload, AI analysis, sync triggers, and write endpoints.

## 9. Error codes

Recommended stable codes: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `DUPLICATE_APPLICATION`, `SOURCE_RATE_LIMITED`, `SOURCE_AUTH_REQUIRED`, `OAUTH_STATE_INVALID`, `EMAIL_SYNC_REQUIRED`, `AI_PROVIDER_ERROR`, `FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE`, `TASK_FAILED`, `CONFLICT_STATE_TRANSITION`, `INTERNAL_ERROR`.
