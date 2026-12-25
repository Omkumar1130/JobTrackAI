# 07 — Job Ingestion, Application Creation, and Per-Job Pipeline

## 1. Where should jobs come from?

Use an adapter-based strategy, starting with the sources that are easiest to support reliably:

1. **Public ATS/career-site APIs** — supported company career boards, such as Greenhouse Job Board API, Lever public postings, and Ashby public job postings. Each requires a company/board identifier.
2. **Manual URL capture** — user pastes a career page or single job URL; store the URL and allow a concise manual record when a reliable structured source is unavailable.
3. **CSV import** — useful for placements-office spreadsheets or personal tracking files. Provide a mapping step and validation preview.
4. **Email job alerts** — with explicit mailbox consent, extract job links from user-selected job alert messages and place them in the discovery queue.
5. **RSS/feed or partner APIs** — use only when the publisher supports the feed and automated reuse is allowed.
6. **User-initiated browser capture** — a future extension can capture the current job page after the user clicks a button; it should not bypass access restrictions.

Avoid building the core around broad scraping of job boards with login walls or uncertain automation permissions. Do not bypass CAPTCHA, authentication controls, or platform restrictions. Build a new adapter only after confirming the source's API terms and rate limits.

## 2. Source adapter contract

Each adapter should return a canonical object such as:

```ts
type NormalizedJob = {
  provider: string;
  externalId?: string;
  companyName: string;
  title: string;
  location?: string;
  workplaceType?: 'onsite' | 'hybrid' | 'remote' | 'unknown';
  employmentType?: string;
  descriptionText?: string;
  requirementsText?: string;
  jobUrl?: string;
  applyUrl?: string;
  sourcePostedAt?: string;
  listingStatus?: 'open' | 'closed' | 'unknown';
  metadata?: Record<string, unknown>;
};
```

Validate URL schemes (`https` normally), field lengths, markup stripping, timestamps, and provider payload shape. Keep the raw payload only if operationally required and subject to retention limits.

## 3. Sync design

1. A scheduled task or user action enqueues a source-sync job.
2. Worker reads source config, applies per-provider rate limits and request timeouts, then fetches a bounded page of data.
3. Adapter normalizes data; ingestion service rejects malformed entries and sanitizes HTML into text.
4. Primary duplicate key: `(source_id, external_id)`.
5. Secondary detection: normalized URL; then company + normalized title + location within a configurable time window. Secondary collisions should be flagged rather than silently merged when uncertain.
6. Update mutable source fields and `last_seen_at`. Preserve `first_seen_at` and application snapshots.
7. A manually entered job should be attached to a per-user `manual` source record so ownership checks remain consistent. Disabling/deleting a connector should remove credentials and stop sync, but retain its source row or a tombstone so historical listings and applications keep their provenance. If the source no longer returns a listing, mark stale/unknown after a grace period. Only mark closed when source data or reliable evidence supports it.
8. Store sync outcome, counts, duration, error code, cursor, and next scheduled time.

Initial polling can be daily or less frequent per source; tune based on source policy, rate limits, and product value. Do not assume every source provides webhooks or incremental cursors.

## 4. Discovery vs saved vs applied

- `job_postings`: all normalized source/manual listings.
- `saved_jobs`: user bookmarks, priority and notes.
- `applications`: created only through **Mark as Applied** or explicit manual creation.

A card should provide separate controls: **Save**, **Open job**, and **Mark as Applied**. `Open job` should open the external application/site; it must not mark the application as submitted. After the user applies externally, they click Mark as Applied and confirm the date/method if needed.

## 5. How does the app know interview rounds?

Use a three-tier source-of-truth hierarchy:

**The extraction worker should run once after ingestion, with a refresh action available when the posting content changes. Save both the extraction status and the stage suggestions so the user can inspect them before applying.

**Tier 1 — Explicit evidence:**** a company page or user-supplied recruitment document explicitly names hiring rounds. Extract only the stated rounds and store source URL/snippet plus confidence.

**Tier 2 — User/company template:** a template saved by the user for a company, role family, or hiring program. Make clear it is the user's reusable configuration, not proof of the employer's current process.

**Tier 3 — Generic AI suggestion:** infer a suggested plan from the role category and available job content. Label the stages `AI suggestion`, allow editing, and never present them as confirmed facts.

A typical default might be: Application submitted → Screening → Assessment/OA (optional) → Technical interview → Managerial/behavioral (optional) → HR/final → Decision. Do not add every optional round automatically if it creates a bloated pipeline; ask the user to choose a template or omit optional stages.

## 6. When should a pipeline be created?

Recommended behavior: generate a preview when the job detail is opened, but instantiate immutable stage records only when the user clicks **Mark as Applied**. This avoids creating application-specific interview tasks for jobs the user has not actually applied to.

Within one database transaction:
1. Validate the job belongs to a source the user can access or is public/manual.
2. Check for an existing active duplicate application.
3. Create `applications` with a snapshot of company/title/URLs and `applied_at`.
4. Choose stage list: verified explicit rounds, selected template, or user default.
5. Store each stage with provenance and sequence; set the first actionable stage as current (or mark Application submitted complete and activate Screening, depending on chosen UX).
6. Add a `job_marked_applied` audit event.
7. Return application and stages to the frontend.

Retry safety: use an `Idempotency-Key` and a server-side duplicate check. Double clicks must not create two applications.

## 7. Dynamic stage updates

- Email detection may move a stage to `in_progress` or `completed`, suggest adding an unrecognized stage, and append an event.
- It must not overwrite a manual stage edit without conflict resolution.
- If an email contains a round not yet in the pipeline, show **Add this round** or, if the user's high-confidence auto-update preference is enabled, add it with `email_detected` provenance and audit trail.
- A rejection or offer may close/advance the application status without deleting the historical stages.
- Stages can be reordered; existing event references use stable stage IDs, not title or array index.

## 8. Five-lane board mapping

| Board lane | Source state | Notes |
|---|---|---|
| Saved | Saved job without an application | Not yet applied |
| Applied | `applications.status = applied` | Includes screening/assessment if user has not advanced top-level status |
| Interviewing | `applications.status = interviewing` | Detailed interview stages exist below |
| Offer | `applications.status = offer` | Preserve offer dates/notes if added later |
| Closed | `rejected`, `withdrawn`, or `closed` | Keep exact reason/status in card detail |

The board is a presentation view; the database status enum and state-transition service remain authoritative.
