# 08 — Email Intelligence and Recruitment Status Detection

## 1. Feature objective

Identify recruitment-related messages, match each message to the correct application, and create a traceable event such as assessment invite, interview schedule, next round, rejection, or offer. The feature is **opt-in**, incremental, and designed to minimize unrelated mailbox exposure.

## 2. Permission and user consent

- Do not connect or read a mailbox until the user completes provider OAuth consent.
- Explain which categories are read, what gets stored, and what can be deleted before the OAuth flow.
- Let the user choose a Gmail label or Outlook folder, sender filters, and a historical lookback window. Default to a small lookback window and relevant-message filtering.
- Request the least-privileged scopes that still support the selected feature. If reading message bodies is needed to distinguish a rejection from an interview invite, metadata-only permissions may not suffice.
- Google classifies Gmail scopes by sensitivity; restricted scopes can require verification and a security assessment when restricted data is stored/transmitted server-side. Confirm the exact scope and review requirements for the deployed app before launch.
- Microsoft Graph provides incremental message synchronization through delta query for supported folders; store the returned cursor as opaque data.

## 3. Gmail and Outlook connector strategy

### Gmail
- OAuth authorization code flow on the server; validate `state`; use HTTPS redirect URIs.
- Search with the Gmail query syntax and selected labels; fetch message metadata first and fetch bodies only for likely job-related messages.
- For incremental updates, Gmail API supports mailbox watch notifications using Cloud Pub/Sub. Watch state expires and must be renewed; process notifications idempotently and periodically reconcile missed changes.
- If push infrastructure is too expensive for MVP, run user-triggered or scheduled incremental sync first, and add push notifications later.

### Microsoft Outlook / Microsoft 365
- OAuth authorization code flow with delegated permissions appropriate for personal mailbox access.
- Use Microsoft Graph message delta for an initial synchronization and then incremental changes; save `@odata.deltaLink`/`@odata.nextLink` exactly as returned.
- Do not parse the delta token or manufacture cursor URLs.

The OAuth provider implementation should be behind a shared `MailProviderAdapter` contract. Keep tokens out of the frontend and logs.

## 4. Message processing pipeline

1. **Sync:** fetch IDs/metadata for new or changed messages in the selected folder/label and time window.
2. **Filter:** check allow-listed recruiting senders/domains where useful, job-related labels, and a lightweight subject/snippet rule.
3. **Fetch minimum content:** fetch plain text/body only for likely relevant messages; strip unsafe HTML and tracking elements.
4. **Normalize:** sender, domain, subject, received time, provider message/thread IDs, minimal text excerpt, body hash.
5. **Classify:** return strict JSON category, confidence, key evidence, likely company/role, any dates/round title, and uncertainties.
6. **Match:** score candidate applications using exact job links/requisition IDs, company domain/name, role title, time window after application, and prior thread linkage.
7. **Decide:** high confidence may auto-create an event if the user explicitly enabled auto-update; medium confidence goes to review; low confidence stays unmatched/unknown.
8. **Apply transactionally:** update stage/application state, insert `email_events`, insert `audit_logs`, and mark event as applied in one transaction.
9. **Notify:** notify user with link to evidence and undo/correction control.

## 5. Classification categories

- `application_confirmation`
- `assessment_invitation`
- `interview_invitation`
- `next_round`
- `rejection`
- `offer`
- `generic_update`
- `unrelated`
- `unknown`

An email that says “we will be in touch” is not a confirmed selection. Automated analysis must distinguish positive tone from an explicit next-round invitation.

## 6. Confidence policy (starting values; tune with measured evaluation)

| Match/classification confidence | Recommended action |
|---|---|
| `>= 0.92` and strong application match | May auto-apply if user has enabled this feature; always write audit record and show evidence |
| `0.70–0.9199` | Create pending review item; do not change application status automatically |
| `< 0.70` | Store unknown/unmatched result or skip according to user preference |

Do not use classifier confidence alone. Require strong matching evidence for consequential transitions such as rejection/offer. Confidence scores are not probabilities unless calibrated against a labeled evaluation set.

Default launch configuration: **review-first mode**. Enable automatic state changes only after precision has been measured and the user has explicitly opted in.

## 7. Application matching

Rank candidates with multiple signals:
1. Exact requisition/application URL or job reference in message/body.
2. Sender domain and company identity.
3. Role title or close lexical match.
4. Email thread relationship to a previously matched event.
5. Message time relative to the recorded application date.

Do not auto-apply a result when two applications are similarly plausible. Show the candidate roles and let the user match it manually.

## 8. Safe stage/state transition rules

- Interview invite: add or match an interview stage; set schedule only if date/time are explicitly parsed and timezone is known.
- Assessment invitation: add/update assessment stage; create a deadline reminder only if a clear deadline was detected.
- Next-round email: mark the previous stage completed only when the message provides evidence that it has concluded; activate/add the next stage.
- Rejection: update application status to `rejected`, preserve the full stage history, and enable undo/correction.
- Offer: update to `offer` only when the message clearly communicates an offer, not merely a positive interview update.
- Conflicts with a manual update: keep the manual state, create a conflict review event, or ask for confirmation.
- Time parsing: preserve original text and detected timezone; if ambiguous, show the text and ask the user to confirm.

## 9. Suggested persistence policy

Persist by default: provider message ID/thread ID, sender, subject, received time, category, confidence, matched application, extracted key facts, minimal excerpt, evidence offsets/reasons, processing status, and body hash. Avoid retaining full email bodies and attachments after classification unless the feature has a clear opt-in use case. Provide a setting to delete imported message metadata and derived events.

## 10. Operations and failure handling

- Renew Gmail watches before expiry; re-establish subscription/notification configuration after renewal.
- Treat provider history/delta cursors as opaque. On cursor invalidation, perform a bounded resync without duplicating events.
- Back off for 429/5xx and respect provider retry instructions.
- Surface `needs_reauth`, revoked consent, expired token, provider outage, parse failure, and no-new-messages states distinctly.
- Log provider IDs only where useful; redact body, subject if sensitive, OAuth tokens, and raw model prompts.

## 11. Human-review UI

Each event card should show: category suggestion, matched company/job, confidence band, message date/sender/subject, a minimal evidence excerpt, proposed state change, and **Accept**, **Ignore**, **Choose application**, and **Undo** actions where applicable.
