# 04 — Data Model and State Design

## 1. Entity map

- `users`: local profile keyed by the verified Clerk subject.
- `job_sources`: source configuration per user (board token, allowed feed URL, import mode; never raw secrets).
- `job_postings`: canonical listing data fetched or manually entered, including interview-round extraction status.
- `job_round_suggestions`: per-listing, evidence-backed explicit rounds and generic AI-suggested rounds, pending user review.
- `saved_jobs`: user bookmark/notes for a job posting.
- `pipeline_templates` / `pipeline_template_stages`: reusable default rounds.
- `applications`: created only after the user marks a job as applied or manually records an existing application.
- `application_stages`: ordered, editable stages for exactly one application.
- `resumes`: private uploaded resume metadata and optionally extracted text.
- `resume_analyses`: one structured analysis result for a resume/job pair or application.
- `email_connections`: OAuth provider account metadata and opaque secret reference.
- `email_events`: minimal email-derived event, classification evidence, confidence, match and review state.
- `reminders`: follow-up/interview/deadline schedules.
- `notifications`: delivered/in-app notification records and idempotency status.
- `background_jobs`: durable queue records for sync, parsing, AI analysis and reminders.
- `audit_logs`: state changes and their origin.

## 2. Relationship summary

- A user has many sources, saved jobs, applications, resumes, email connections, reminders and audit records.
- A source returns many job postings.
- A job posting has many round suggestions, can be saved by many users (in a shared-source architecture), and can have a user's application.
- An application has many ordered stages and many email events.
- A resume can be analyzed against multiple job postings.
- An email connection emits many email events.
- An accepted email event may point to the application/stage it helped update.

The starter schema is optimized for a single-user-owned-source MVP. If postings must be shared globally across users later, split provider/source configuration from user subscriptions and make job-posting cache rows global.

## 3. Important model choices

### Job posting vs. saved job vs. application
- A posting is source data, not proof of user action.
- A saved job is a user preference and has no application date.
- An application records the user's claimed application date and a snapshot of the role details at that time.
- Do not delete application history when a source later closes or removes the posting.

### Five-lane board vs. round pipeline

High-level board lanes: `Saved`, `Applied`, `Interviewing`, `Offer`, `Closed`.

Underlying application status values: `applied`, `interviewing`, `offer`, `rejected`, `withdrawn`, `closed`. `rejected` and `withdrawn` both appear in the `Closed` board lane but remain distinct in details and analytics.

Detailed per-application stage values: `not_started`, `in_progress`, `completed`, `skipped`. A stage also records provenance (`explicit_source`, `template`, `ai_suggested`, `manual`, `email_detected`). The application service must keep only one stage marked as current.

### Suggested default template

1. Application submitted
2. Recruiter / resume screening
3. Online assessment (optional)
4. Technical interview 1
5. Technical interview 2 (optional)
6. Managerial / behavioral interview (optional)
7. HR / final discussion (optional)
8. Offer / decision

These are suggestions only. The user may choose a simpler five-stage template, and the app should never claim the company uses a round it did not explicitly verify.

## 4. Email event state machine

`received -> normalized -> classified -> matched | unmatched -> pending_review | auto_applied | user_accepted | ignored`

Rules:
- Replaying the same provider message must not create duplicate events.
- A matched event can remain pending for user approval.
- Accepted/applied events record old and new application/stage values in audit history.
- Rejected/withdrawn/offer state changes must be reversible by a user correction action.

## 5. Resume analysis record

Store the provider, model, schema version, prompt version, score, result JSON, and processing state. Keep raw extracted text only as long as required by the feature and the user's retention setting. Prefer not to include the full resume in application logs, analytics, or email prompts.

## 6. Indexing and uniqueness

- Unique `(user_id, auth_subject)` or simply unique `auth_subject` depending on identity provider semantics.
- Unique `(source_id, external_id)` for provider listings where external IDs exist.
- Unique `(email_connection_id, provider_message_id)` for email event deduplication.
- Index `applications(user_id, status, applied_at)` and `application_stages(application_id, sort_order)`.
- Index `job_postings(company_name, title, location)` for search/filtering; for full-text search consider MySQL FULLTEXT after testing relevant languages and tokenization.

## 7. Data lifecycle

- Source listing expires or is marked `closed`/`unknown` without erasing application history.
- User can unsave/dismiss postings.
- User can disconnect email, purge tokens, clear email events and derived data.
- User can delete a resume and its derived analyses according to the documented cascade behavior.
- Audit records should be retained for enough time to support troubleshooting and undo; define a product policy before production.
