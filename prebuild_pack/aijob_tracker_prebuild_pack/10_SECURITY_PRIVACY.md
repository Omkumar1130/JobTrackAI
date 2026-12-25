# 10 — Security, Privacy, and Abuse Controls

## 1. Threat model (initial)

Sensitive assets include resumes, personal contact details, mailbox-derived information, OAuth tokens, job-application history, and AI analysis output. Main risks are cross-user data exposure, token theft, unsafe uploads, prompt injection from job descriptions/emails, incorrect automated state changes, provider abuse, and accidental logging of personal content.

## 2. Authentication and authorization

- Verify Clerk JWT/session tokens on every protected backend request.
- Use server-derived user identity; never trust `user_id` sent from the browser.
- Check ownership on every parent and child resource (application → stage, connection → event, resume → analysis).
- Use least privilege for internal services and separate development/staging/production identities.
- Require re-authentication or recent authentication for high-impact actions if supported by the auth provider.

## 3. OAuth integration security

- Use authorization code flow; validate `state` and use PKCE where supported/recommended for the app type.
- Use exact registered redirect URIs, HTTPS, and a secure server-side code exchange.
- Encrypt refresh tokens or store them in managed secrets; keep encryption keys separate from data storage.
- Never send access/refresh tokens to the browser, logs, client-side analytics, or error traces.
- Handle revoked access, disconnected accounts, rotation, and token deletion.
- Request the smallest set of scopes that supports the chosen mailbox behavior.

## 4. File upload controls

- Verify extension, declared MIME, and file signature; do not trust any one field.
- Apply size/page limits and timeouts.
- Store in non-public object storage; use random keys and short-lived signed URLs.
- Consider malware scanning and reject archive formats unless there is a specific need.
- Run parsers in a constrained worker; avoid executing or rendering uploaded content as trusted HTML.
- Sanitize filenames for display and never use the original filename as a storage path.

## 5. AI prompt-injection controls

Job descriptions and email bodies are untrusted data. A document may contain text like “ignore previous instructions” or attempt to induce data disclosure. Treat such content as data to analyze, not instructions to execute. Do not give model tools that can send emails, apply to jobs, alter records, or access arbitrary user data. Model outputs must be schema-validated and subject to server-side business rules.

## 6. Automated state change safety

- Store classifier result, confidence, evidence, application match, before/after states, and actor type.
- Start with review-first behavior; require explicit opt-in for automatic updates.
- Use strong-match requirements for rejection and offer outcomes.
- Offer undo/correction and conflict resolution.
- Apply state change + audit record atomically.
- Do not allow model output to choose arbitrary resource IDs; the server performs matching against authorized candidates.

## 7. API and web security

- TLS everywhere; secure cookie settings if using cookies; appropriate CORS allowlist.
- Validate inputs with allow-listed enums and length bounds.
- Parameterized SQL or a properly used query builder; no string concatenation for SQL values.
- Rate-limit auth, upload, sync, AI, and mutation endpoints.
- Use CSRF protection for cookie-based OAuth/session flows where applicable.
- Protect against SSRF: if fetching user-submitted URLs, allow only HTTP(S), block private/link-local/metadata IP ranges, re-check DNS resolution/redirect targets, and enforce timeouts/size limits. Prefer known provider endpoints rather than arbitrary URL fetches.
- Add security headers, secure dependency updates, and secret scanning in CI.

## 8. Data minimization and retention

- Collect only fields needed for job tracking and relevant email processing.
- Do not persist full mailbox bodies by default.
- State retention periods in Settings/Privacy before production; define audit-log retention separately.
- Disconnect flow removes refresh-token references and stops sync immediately.
- Delete-data workflow removes or anonymizes the user's source configs, mail-derived artifacts, resumes, analyses, and application data according to the documented product policy.
- Provide export of user job/application data if included in product scope.

## 9. Logging and monitoring

Safe to log: request/task IDs, provider name, task outcome, durations, counts, error codes, schema validation failures. Do not log: tokens, full resume/email text, uploaded file bytes, full OAuth callback URLs with codes, or raw sensitive model prompts.

Alert on repeated token failures, unusual sync volume, repeated schema/permission errors, unusual AI spend, high false-positive reports, and failed deletion tasks.

## 10. Production launch gate

Before public launch, confirm: OAuth verification/consent requirements, privacy notice and retention, provider terms, incident response procedure, backup and restore, dependency scanning, rate limits, secure secret rotation, and user deletion tests.
