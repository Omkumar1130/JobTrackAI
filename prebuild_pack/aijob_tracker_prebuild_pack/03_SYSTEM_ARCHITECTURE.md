# 03 — System Architecture

## 1. Architectural style

Start as a **modular monolith**: one Express API application, one MySQL database, and one worker process. Keep clear module boundaries so the workers can be separated later without prematurely operating many microservices. This gives a small team simpler local development and deployment while preserving clean integration seams.

## 2. Major components

### Frontend — React + Vite
- Pages: Dashboard, Discover Jobs, Job Detail, Applications Board, Application Detail, Resume Lab, Email Updates, Reminders, Settings.
- Typed API client; server remains authoritative for authorization and business rules.
- UI state is not the source of truth for application status.
- Show provenance chips such as `Company source`, `Template`, `AI suggestion`, `Email detected`, and `Manual`.

### API — Node.js + Express
Suggested modules:

```text
src/
  app.ts
  config/
  middleware/       # auth, request ID, validation, error handling, rate limits
  modules/
    users/
    job-sources/
    jobs/
    saved-jobs/
    applications/
    pipeline-templates/
    resumes/
    ai-analysis/
    email-integrations/
    email-events/
    reminders/
    audit/
  integrations/
    ats/             # common interface + Greenhouse/Lever/Ashby adapters
    gmail/
    microsoft-graph/
    llm/             # Gemini/OpenRouter adapters
  workers/           # source sync, email sync, analysis, reminders
  db/                # migrations, repositories, transaction helpers
  shared/            # types, schemas, constants
```

### Database — MySQL 8
Stores normalized job postings, user saves, applications, per-application stages, templates, analysis metadata, email connection metadata/events, reminders, and audit logs. OAuth refresh tokens should live in a managed secret store or be encrypted with a separately managed key; never store a raw token in a normal JSON config field.

### Workers and async jobs
Long operations (source refresh, resume PDF extraction/AI analysis, mailbox sync, reminder delivery) should use a durable queue. The starter schema includes a MySQL-backed `background_jobs` table for the earliest local MVP; when concurrency/retries require it, add Redis + BullMQ. Every task needs a unique idempotency key, bounded retries, status, and last error safe for user display.

### Storage
Uploaded resumes and any retained artifacts live in private object storage with opaque keys and short-lived signed download URLs. Do not put files under a public static directory.

## 3. Data and control flow

1. Connector fetches jobs from an allowed source.
2. Adapter maps source fields to the canonical `job_postings` model.
3. Ingestion service validates, normalizes, and deduplicates; source metadata is preserved.
4. A user may save a listing. No application or pipeline exists yet.
5. Clicking Mark as Applied calls one transaction: create application snapshot, instantiate pipeline stages, set initial stage and status, create audit event.
6. Email worker incrementally fetches allowed mail, normalizes a minimal representation, classifies it, tries matching, then stores an event or review item.
7. Accepted email event updates stage/application with a transaction and audit log; uncertain events remain pending.
8. Reminder worker emits due notifications idempotently.

## 4. Provider interface examples

```ts
interface JobSourceAdapter {
  provider: 'greenhouse' | 'lever' | 'ashby' | 'rss' | 'manual';
  fetchJobs(config: SourceConfig, cursor?: string): Promise<NormalizedJob[]>;
}

interface MailProviderAdapter {
  provider: 'gmail' | 'microsoft';
  getChanges(connectionId: string, cursor?: string): Promise<MailChangePage>;
  getMessage(messageId: string): Promise<NormalizedMailMessage>;
}

interface LlmProvider {
  analyzeResume(input: ResumeAnalysisInput): Promise<unknown>;
  classifyRecruitmentEmail(input: EmailClassificationInput): Promise<unknown>;
}
```

The service layer validates unknown provider responses before using them. No provider payload should be trusted merely because it came from a remote API or an AI model.

## 5. Deployment topology

**MVP:** one web frontend deployment, one API deployment, one worker deployment, managed MySQL, private object storage, provider APIs, and centralized logs. Use separate development/staging/production credentials. A worker can initially run as a second process from the same codebase.

## 6. Cross-cutting concerns

- Authentication: Clerk session/JWT verified server-side.
- Authorization: every query for a user-owned resource must include the authenticated user ID.
- Data integrity: transactions around application creation, pipeline transitions, and accepted email events.
- Idempotency: source external IDs, provider message IDs, and idempotency keys for user-triggered writes.
- Reliability: timeouts, retries, rate-limit awareness, sync cursors, and dead-letter handling.
- Observability: request ID, job/task ID, provider, duration, result count, outcome code; redact private payloads.
- Feature flags: email auto-update and each mailbox provider should be independently disableable.

## 7. Key architecture decisions

- **Modular monolith before microservices:** simplest operational footprint for an individual/student team.
- **Source listing separate from application:** avoids implying a job has been applied for when it was only imported.
- **Per-application stages:** different employers and roles can have different rounds.
- **Pipeline template + source evidence:** extracted rounds can be combined with defaults without pretending guesses are facts.
- **Event/audit trail:** needed to explain and undo automation.
- **Email processing is opt-in and incremental:** mailbox content is highly sensitive and a classifier can be wrong.
