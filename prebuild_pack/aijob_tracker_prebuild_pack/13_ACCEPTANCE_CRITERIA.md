# 13 — User Stories and Acceptance Criteria

## Story 1 — Discover and save a job

**As a job seeker**, I want to collect a listing from a supported source so I can review it later.

Acceptance:
- The job card displays title, company, location, source, posted/last-seen time if available, and external URL.
- Save/dismiss actions persist after refresh.
- Repeated syncs do not create duplicate cards for the same source listing.
- No application record is created by import or save.
- The job detail page eventually shows round extraction status; any extracted round has provenance and source evidence, while generic suggestions are labeled as AI suggestions.

## Story 2 — Mark a job as applied

**As a job seeker**, I want to record that I actually submitted an application and start tracking its rounds.

Acceptance:
- The UI distinguishes `Open job` from `Mark as Applied`.
- The user can set/confirm the application date and method.
- One transaction creates the application and a stage snapshot.
- The response explains if stages are source-confirmed or template suggestions.
- Double-click/retry produces one application.
- The job appears in Applied on the dashboard and retains its application history if the source listing later closes.

## Story 3 — Customize the pipeline per employer

**As a job seeker**, I want each application to have its own recruitment rounds.

Acceptance:
- User can add, rename, reorder, skip and complete stages.
- Editing the default template does not silently change existing applications.
- Only one stage is current.
- Each stage shows its provenance, date, and notes.
- A round extracted from a source includes its source reference where available.

## Story 4 — Analyze resume fit

**As a job seeker**, I want to see how my resume aligns with a specific role.

Acceptance:
- User selects a resume and a job description.
- Result is structured, schema-validated, and contains matched skills with evidence plus missing/weak skills.
- A parser or provider failure has a retryable, human-readable state.
- Result labels the score as an estimate and not as an actual ATS score.
- User can delete the resume and derived analysis under the defined policy.

## Story 5 — Detect an interview email

**As a job seeker**, I want the app to recognize a recruitment message and suggest a tracker update.

Acceptance:
- Sync runs only after explicit OAuth consent.
- Message is deduplicated by provider/message ID.
- Proposed category and application match include confidence and evidence.
- Low/medium-confidence messages require review.
- Accepting a suggestion creates an audit record; rejecting it leaves application state unchanged.
- The user can disconnect the mailbox and stop future sync.

## Story 6 — Handle rejection or offer

**As a job seeker**, I want an employer's clear rejection or offer email to update the correct application.

Acceptance:
- A rejection/offer is not inferred from sentiment alone.
- Matching requires strong application evidence and ambiguous matches go to review.
- If automatic updates are enabled, change is visible with source, date and undo control.
- Historical rounds remain available after the application status changes.

## Story 7 — Stay on top of deadlines

**As a job seeker**, I want a reminder before a deadline or interview.

Acceptance:
- Reminder respects the user's time zone.
- Re-running a scheduler doesn't send duplicates.
- Completing/dismissing a reminder persists correctly.
- If a deadline came from AI email extraction and is ambiguous, user confirms it first.

## Story 8 — Privacy and control

**As a user**, I want to know what data is connected and be able to disconnect/delete it.

Acceptance:
- Connected provider, scope summary, and last sync are visible.
- OAuth tokens never appear in browser responses or logs.
- Disconnect invalidates/deletes token references and disables the worker.
- Delete controls cover stored files and derived records according to policy.
