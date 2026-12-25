# 01 — Product Requirements Document (PRD)

## 1. Product summary

AIJob Tracker helps an individual manage the full job-search lifecycle: discover roles, evaluate fit, record applications, manage interview rounds, and detect relevant recruitment updates from email. Its differentiator is the relationship between a job-specific application pipeline, AI-assisted resume fit analysis, and evidence-backed email intelligence.

## 2. Problem statement

Job seekers frequently store opportunities in separate bookmarks and spreadsheets, forget follow-up dates, use one generic pipeline for different employers, and miss important email updates. Resume tailoring is also hard to manage consistently across many job descriptions.

## 3. Target users

- Students and recent graduates managing campus and off-campus applications
- Early-career candidates applying to multiple companies and roles
- Job seekers who want transparent resume-to-role feedback and reminders

## 4. Goals

1. Let users collect job postings in one searchable workspace.
2. Keep a clear distinction between a discovered/saved job and an actual application.
3. Create an editable, job-specific interview pipeline when a user marks a job as applied.
4. Compare a selected resume with a job description and explain the score with evidence.
5. Detect likely recruitment emails and suggest safe, traceable status updates.
6. Provide reminders, history, and a useful view of the overall application funnel.

## 5. Non-goals for the first release

- Automatically submitting applications on behalf of users
- Circumventing job-board restrictions, logins, CAPTCHAs, or anti-bot protections
- Guaranteeing interview-round predictions or hiring outcomes
- Reading every message in a mailbox indiscriminately
- Training custom foundation models on private user resumes or emails
- Team/enterprise recruiter workflows or employer-side applicant tracking

## 6. Core user journeys

### Journey A — Discover and save
1. User connects an allowed job source, imports a CSV, pastes a career URL, or manually adds a posting.
2. The system normalizes fields, marks the provenance, and detects duplicates.
3. User searches/filters the job list and saves or dismisses an opportunity.
4. Saving does not create an application.

### Journey B — Mark as applied
1. User opens a job and visits the external apply URL.
2. After submitting the application on the employer's website, the user clicks **Mark as Applied**.
3. The app creates an application record with `applied_at`, preserves the job snapshot, and generates suggested stages from an explicitly extracted process or a chosen/default template.
4. User reviews, edits, or reorders the pipeline. The app logs the initial stages and source for each stage.

### Journey C — Resume fit analysis
1. User uploads/selects a resume and chooses a job.
2. The server validates the file, extracts text, and performs deterministic checks before AI analysis.
3. AI returns structured fit findings, evidence, missing skills, and suggestions; backend validates the result.
4. UI explains that a score is an estimate, shows evidence, and lets the user rerun after edits.

### Journey D — Email-driven update
1. User explicitly connects Gmail or Outlook and chooses a minimal scan scope (for example, a job-search label/folder or relevant date window).
2. The system syncs incrementally and stores message IDs plus minimal metadata.
3. A classifier detects possible job-related messages and matches them to an application.
4. High-confidence outcomes can be recorded with an audit trail according to the user's auto-update preference; uncertain cases are presented for review.
5. User can correct, undo, disconnect, or delete imported email-derived data.

## 7. MVP feature priorities

### P0 — Required for initial usable release
- Authentication and per-user authorization
- Manual add, URL capture, CSV import, and at least one or two approved career-site connectors
- Job list, search, filters, duplicate detection, save/dismiss controls
- Separate **Mark as Applied** action
- Configurable templates and per-application round pipeline
- Application Kanban and detailed timeline
- Reminders with time zone support
- Basic resume upload and resume-to-JD analysis
- Audit history for manual and automated changes

### P1 — After core flows are stable
- Gmail integration with restricted message filtering and review queue
- Email classification and application matching
- Provider status, sync error UI, OAuth disconnect and data deletion
- AI-generated cover-letter/answer suggestions with user approval
- Better analytics and interview preparation per round

### P2 — Expansion
- Microsoft Outlook integration if not already included in P1
- Browser extension for user-initiated job capture
- More ATS connectors, RSS/partner feeds where allowed
- Calendar integration and interview conflict detection
- More advanced analytics, export/import, and optional local-first mode

## 8. UX model

Recommended navigation: **Dashboard**, **Discover Jobs**, **Applications**, **Resume Lab**, **Email Updates**, **Reminders**, and **Settings & Integrations**.

Recommended five high-level board lanes: **Saved**, **Applied**, **Interviewing**, **Offer**, **Closed**. Rejected and withdrawn remain distinct values within `Closed`. The detailed application view holds the configurable round-by-round pipeline (for example, OA, technical, managerial, HR), so the high-level board does not become cluttered by every interview round.

## 9. Success metrics

- Time required to record a new application
- Percentage of imported postings correctly deduplicated
- Percentage of email events correctly matched to the right application
- Email classifier precision for rejection / interview / offer categories
- False automatic stage transitions per 100 classified messages
- Resume analysis completion rate and user-rated usefulness
- Reminder completion rate
- OAuth disconnect and delete-data operations completing successfully

Do not optimize just for total jobs imported or AI score accuracy; precision, trust, and reversible state transitions matter more.

## 10. Product principles

- User intent beats inference: only an explicit action creates an application.
- Provenance is visible: display whether a round came from a company source, a template, AI suggestion, email, or user edit.
- Automation is reversible: every automated update can be inspected and undone.
- Privacy by default: mailbox access is opt-in and narrowly scoped.
- Explain AI outputs: show the evidence behind scores and classifications.
