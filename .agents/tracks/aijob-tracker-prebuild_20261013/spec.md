# Specification: AIJob Tracker Prebuild Architecture & Roadmap

## Overview
Comprehensive engineering implementation of the 23-component AIJob Tracker prebuild architecture (`AIJOB_TRACKER_PREBUILD_SUMMARY.txt`), enforcing the Three-Record Separation lifecycle, complete 17-table MySQL relational model, per-application pipeline templates, evidence-backed stage transitions with single-active-stage invariants, and append-only audit logs with undo capability.

## Core Architectural Invariants
- **Invariant 1 (Tenant Isolation)**: All database queries must filter strictly by the authenticated `user_id` derived from JWT.
- **Invariant 2 (Explicit Application Intent)**: Importing or saving a posting NEVER creates an application row. Only an explicit user "Mark as Applied" action instantiates an application record.
- **Invariant 3 (Idempotency)**: "Mark as Applied" must be idempotent via client-generated keys and active posting duplicate checks.
- **Invariant 4 (Single Active Stage)**: Exactly ONE stage per application can be active (`is_current = true`) at any given moment. Enforced via database transactions.
- **Invariant 5 (Audit Immutability & Traceability)**: Every stage progression, status change, and email-triggered update writes an immutable audit record with before/after state and provenance.
- **Invariant 6 (Evidence-First Provenance)**: Rounds, suggestions, and classification tags display explicit provenance: `[Company Source]`, `[Template]`, `[AI Suggestion]`, `[Email Detected]`, `[Manual]`.

## Functional Requirements

### FR-1: Complete 17-Table Relational Schema
Migrate and maintain the full 17 tables from `05_mysql_schema.sql`:
1. `users`: Auth and profile.
2. `background_jobs`: Async queue for resume text parsing, LLM calls, and sync.
3. `job_sources`: Connector configs for Greenhouse, Lever, Ashby, manual, CSV.
4. `job_postings`: Canonical discovered jobs.
5. `job_round_suggestions`: Extracted vs AI-suggested rounds with evidence excerpts.
6. `saved_jobs`: User bookmarks linking `user_id` and `job_posting_id`.
7. `pipeline_templates`: Reusable template definitions.
8. `pipeline_template_stages`: Ordered stage definitions in templates.
9. `applications`: Active applications created on "Mark as Applied".
10. `application_stages`: Live job-specific interview stages.
11. `resumes`: User uploaded resume file metadata and SHA256 hashes.
12. `resume_analyses`: Structured AI match scores and gap analysis.
13. `email_connections`: Gmail / Outlook OAuth credentials.
14. `email_events`: Classified recruitment emails with confidence scores.
15. `reminders`: Follow-up reminders and interview schedule timers.
16. `notifications`: In-app notification center alerts.
17. `audit_logs`: Append-only transition audit records.

### FR-2: Pipeline Templates Engine
- Endpoints to list and create reusable pipeline templates (`/api/pipeline-templates`).
- Pre-seed standard templates: "Standard Tech Loop (4 Rounds)", "Startup Fast-Track (3 Rounds)", "Enterprise & FAANG (5 Rounds)".
- "Mark as Applied" accepts an optional `pipeline_template_id` to clone stages from a template.

### FR-3: Per-Application Stages & Lifecycle Management
- Manage live interview stages for an application (`GET /api/jobs/:id/stages`, `PATCH /api/jobs/:id/stages/:stageId`).
- Transactionally advance current stage to the next stage while enforcing Invariant 4 (`is_current = true` on exactly one stage).
- Provide 1-click "Undo Last Change" (`POST /api/jobs/:id/undo`) utilizing `audit_logs`.

### FR-4: Job Round Suggestions & Evidence Panel
- Retrieve and extract interview rounds from job descriptions.
- Allow users to accept or dismiss suggested rounds with clear provenance badges.

### FR-5: In-App Notification Center
- Track reminder alerts, upcoming interviews, and recruitment events (`/api/notifications`).
- Unread badge indicator in navigation dock and dashboard header.

## Acceptance Criteria
- [x] Three-Record Separation strictly preserved across discovery, saved jobs, and applications.
- [ ] All 17 tables present in MySQL database schema.
- [ ] Pipeline templates API available with default seeded templates.
- [ ] Live application stages can be inspected, updated, and advanced with atomic transaction.
- [ ] Audit log records every transition with before/after state; 1-click Undo reverts the state.
- [ ] Round suggestions evidence panel displays confidence and source excerpt.
- [ ] In-app notification center delivers real-time alerts.
