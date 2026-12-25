# 12 — Implementation Roadmap

## Phase 0 — Finalize product decisions (before coding)

Deliverables: reviewed PRD/SRS, approved schema, resolved questions in `14_DECISIONS_AND_OPEN_QUESTIONS.md`, data retention draft, source connector list, OAuth feasibility check.

**Exit criteria:** every P0 feature has an acceptance test; no ambiguity over when an application gets created or when email can change status.

## Phase 1 — Foundation

- Initialize React + Vite + TypeScript and Express + TypeScript.
- Configure Clerk auth and backend JWT verification.
- Configure MySQL migrations, repositories, schema validation, logging and request IDs.
- Add private file-storage abstraction and configuration/secret management.
- Add CI for lint, type-check, tests, migration validation, and dependency/secret checks.

**Exit criteria:** user can sign in; API tenant isolation is tested; migrations run from a clean database.

## Phase 2 — Job discovery and tracking core

- Manual job create and URL capture.
- Add Greenhouse public board adapter, then Lever/Ashby as required.
- CSV import with preview and field mapping.
- Deduplication, search/filter, save/dismiss, source sync status.
- External Open Job link and separate Mark as Applied action.
- Application record creation with transaction/idempotency.

**Exit criteria:** importing/saving never creates an application; Mark as Applied creates exactly one application.

## Phase 3 — Pipeline and reminders

- Pipeline template CRUD and default templates.
- Job detail evidence panel: explicit rounds vs template vs AI suggestion.
- Per-application stages, reorder/edit/complete/skip/reschedule.
- Five-lane Kanban, details timeline, audit history and undo.
- Reminder creation, scheduled delivery, time-zone handling and duplicate-send prevention.

**Exit criteria:** separate jobs have independent pipelines; manual and automated stage changes are traceable.

## Phase 4 — Resume Lab

- Upload validation, private storage, PDF parsing worker, failure states.
- Structured AI response schema and provider adapter.
- Resume/JD scoring rubric, evidence-backed matched/missing skills, analysis history.
- Provider timeout, fallback, cost limits, regression evaluations.

**Exit criteria:** malformed or unsupported model responses are not shown as successful analysis; evidence is visible for every claim.

## Phase 5 — Email integration (review-first)

- Complete OAuth verification/consent setup for chosen provider.
- Gmail integration first if product demand supports it; add Outlook using Graph delta when required.
- Narrow folder/label and date-window preferences, incremental sync, deduplication.
- Message classifier, candidate-application matching, review queue, user accept/ignore/rematch.
- Audit and undo; disconnect/deletion; sync health.

**Exit criteria:** no cross-user leak, no duplicate events, ambiguous emails do not auto-update, disconnect stops sync and clears token references.

## Phase 6 — Carefully gated automation

- Evaluate classifier using labeled real-world test examples with user permission.
- Add user-facing auto-update toggle, thresholds and category-level settings.
- Start with low-impact updates; keep rejection/offer high precision and reversible.
- Add Gmail push notifications/watch renewal or scheduled sync optimization after reliability testing.

**Exit criteria:** documented precision threshold, audit evidence, undo path, notification, and operational alerts.

## Phase 7 — Production hardening

- Backups/restore drill, load tests, security review, observability dashboards.
- Retention, export, delete-user, token rotation and incident process.
- Accessibility and responsive layout check.
- Verify source terms, OAuth compliance, provider quotas and AI-provider retention terms.
- Staging smoke tests and release checklist.

## Suggested solo-developer order

Build **job discovery → explicit application creation → per-job pipeline → reminders → resume analysis → email review queue → optional auto-update**. Email automation is powerful, but it should not block the product's core job-tracking workflow or ship before matching quality is measurable.
