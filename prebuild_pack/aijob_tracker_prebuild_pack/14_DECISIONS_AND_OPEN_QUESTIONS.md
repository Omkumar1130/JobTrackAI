# 14 — Decisions and Open Questions

This file is meant to be reviewed before project implementation. Recommended defaults are marked **Recommended**; change them deliberately rather than leaving them implicit.

## 1. Product scope

1. **Which job sources must be supported in the MVP?**
   - Recommended: manual add, CSV import, and two ATS adapters for company boards the user targets most often.
2. **Should fetched jobs be global across all users or owned by one user?**
   - Recommended MVP: per-user source configuration, with a later global normalized cache if scale needs it.
3. **Should the app ever submit applications automatically?**
   - Recommended: no. Open the employer's apply URL and let the user click Mark as Applied after submitting externally.
4. **How should duplicate applications/reapplications work?**
   - Recommended: warn if an active application exists for the same posting; allow a new application only through an explicit reapply action.

## 2. Pipeline behavior

5. **What are the default five Kanban lanes?**
   - Recommended: Saved, Applied, Interviewing, Offer, Closed.
6. **Do you want a template selected for every company/role or an automatic default?**
   - Recommended: user default template, with optional company/role matches and editable preview.
7. **When to create stage rows?**
   - Recommended: preview during discovery/detail, create stage rows when Mark as Applied is clicked.
8. **Should AI-inferred rounds be inserted by default?**
   - Recommended: preview them with clear `AI suggestion` provenance; require user acceptance before they become active stages.

## 3. Email intelligence

9. **Which provider comes first: Gmail or Outlook?**
   - Recommended: implement the provider with the clearest consent/verification and likely user demand first; keep a provider adapter to support both.
10. **Should email only suggest updates, or auto-update applications?**
    - Recommended: review-first by default; automatic updates are opt-in and category/threshold controlled.
11. **How much email history should the initial connection scan?**
    - Recommended: small configurable window (for example, 30 days) plus a selected label/folder and job-related filters.
12. **Should full email body be retained?**
    - Recommended: no; fetch the body when needed, persist minimal evidence and an excerpt only, and delete transient body data after processing.
13. **What happens if a message matches two jobs at one company?**
    - Recommended: do not auto-update; ask the user to choose.

## 4. Resume analysis

14. **PDF only or PDF + DOCX?**
    - Recommended: PDF first if using `pdf-parse`; add DOCX only with a tested parser and malicious-file controls.
15. **Where are files stored?**
    - Recommended: private object storage with opaque keys and short-lived signed URLs.
16. **How are AI provider costs limited?**
    - Recommended: per-user rate limit, request size limit, timeout, one bounded fallback, and result metadata for tracking.
17. **Will users see a single fit score or a multidimensional view?**
    - Recommended: score plus breakdown and evidence; a score alone is not sufficiently explainable.

## 5. Engineering and operations

18. **What is the target deployment platform?**
    - Decide frontend, API, worker, MySQL, object storage, queue, logging and backups together.
19. **Is TypeScript acceptable?**
    - Recommended: yes for frontend and backend to share API/schema types.
20. **Queue now or later?**
    - Recommended: durable background task interface from day one; MySQL-backed queue for earliest MVP, Redis/BullMQ when needed.
21. **What is the data retention policy?**
    - Must be decided before enabling mailbox access publicly.
22. **What is the expected usage/cost limit?**
    - Set AI analysis limits, mailbox sync frequency, source polling cadence, and maximum upload size.

## 6. Initial decisions recommended for implementation

- React/Vite/TypeScript + Express/TypeScript + MySQL 8.
- Clerk for identity; the app database stores Clerk subject and profile metadata only.
- Modular monolith plus worker process.
- Manual import and official/authorized job source APIs first.
- A separate saved-job relation and application table.
- Templates + per-application stage snapshot.
- Gemini primary + OpenRouter fallback behind a provider interface, with schema validation.
- Email integration behind a feature flag; review-first default.
- Store provenance and audit all automation.
