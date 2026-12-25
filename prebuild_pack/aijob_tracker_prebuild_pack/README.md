# AIJob Tracker — Pre-Development Pack

**Purpose:** a build-ready planning baseline for an AI-powered job discovery, application pipeline, resume analysis, and email-based recruitment update tracker.

## Product principle

The system has three distinct records and workflows:

1. **Job posting** — a job discovered from a source. Discovery alone never means the user applied.
2. **Saved job** — a posting the user bookmarked to consider.
3. **Application** — created only when the user explicitly clicks **Mark as Applied** (or creates one manually). The application owns its per-job interview pipeline and status history.

Recruitment emails may suggest or confirm events, but their confidence and source must be recorded. Unknown or ambiguous messages go to a review queue.

## What's included

| File | Purpose |
|---|---|
| `01_PRODUCT_REQUIREMENTS.md` | Product scope, personas, MVP, non-goals, success measures |
| `02_SOFTWARE_REQUIREMENTS_SPEC.md` | Functional requirements, quality attributes, acceptance requirements |
| `03_SYSTEM_ARCHITECTURE.md` | Component boundaries, data flows, deployment, architecture decisions |
| `04_DATA_MODEL.md` | Entities, relationships, state models, retention notes |
| `05_mysql_schema.sql` | MySQL 8 starter schema / initial migration, including job-round suggestions, durable worker queue and notifications |
| `06_API_CONTRACT.md` | REST endpoints, payload conventions, errors and behavior |
| `07_JOB_INGESTION_AND_PIPELINE.md` | Job sources, sync/deduplication, extraction, application and stage generation |
| `08_EMAIL_INTELLIGENCE.md` | Gmail/Outlook consent, sync, classification, confidence and review workflow |
| `09_AI_RESUME_ANALYSIS.md` | Resume parsing, matching, grounded AI outputs and provider fallback |
| `10_SECURITY_PRIVACY.md` | Security, OAuth, least privilege, secrets, privacy, audit and threat controls |
| `11_TEST_STRATEGY.md` | Unit, integration, contract, security, AI-evaluation and end-to-end tests |
| `12_IMPLEMENTATION_ROADMAP.md` | Phased engineering plan and definition of done |
| `13_ACCEPTANCE_CRITERIA.md` | Concrete user stories and acceptance criteria |
| `14_DECISIONS_AND_OPEN_QUESTIONS.md` | Recommended decisions and questions to resolve before implementation |
| `15_API_OPENAPI.yaml` | Starter OpenAPI 3.1 contract for core endpoints |
| `.env.example` | Environment variable names without real credentials |
| `diagrams/system_architecture.mmd` | Mermaid component architecture |
| `diagrams/job_to_application_flow.mmd` | Mermaid job discovery and application lifecycle |
| `diagrams/email_event_flow.mmd` | Mermaid email classification/update lifecycle |
| `diagrams/entity_relationships.mmd` | Mermaid core data model |
| `SOURCES_AND_INTEGRATION_NOTES.md` | Official API references and integration constraints |

## Recommended build order

1. Read `01`, `02`, `03`, and `14`; resolve critical scope questions.
2. Review `04` and run `05_mysql_schema.sql` in a development database.
3. Implement authentication, job discovery, saving, and explicit application creation.
4. Implement configurable per-application pipelines and audit history.
5. Add resume analysis with schema-validated AI responses.
6. Add email integration behind an explicit opt-in feature flag.
7. Add reminders, observability, privacy controls, and production hardening.

## Initial stack

- Frontend: React + Vite + TypeScript recommended
- API: Node.js + Express + TypeScript recommended
- Identity: Clerk; store Clerk subject IDs, not passwords, in the application database
- Database: MySQL 8
- Resume parsing: `pdf-parse` for text extraction, with file-type and size validation
- AI: provider adapter for Gemini and OpenRouter; validate every model response against a strict schema
- Async work: start with a database-backed jobs table or one lightweight queue; introduce Redis/BullMQ only when needed
- Files: private object storage; never expose uploaded resumes through public URLs
- Email: Gmail API and Microsoft Graph using user-authorized OAuth, narrow message filters, and incremental sync

## Important limits

- A job board API can reliably provide published job data only to the extent its source exposes it. It does not usually expose a complete interview-round plan.
- Do not scrape logged-in job boards, bypass access controls, or assume third-party terms allow automated collection. Prefer official/authorized APIs, permitted feeds, user-initiated capture, and manual import.
- Email classification is probabilistic. Preserve evidence, confidence, and reversibility; do not treat an AI guess as an authoritative employer decision.
- This pack is a specification baseline, not a claim that integrations have been implemented or credentials have been configured.
