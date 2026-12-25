# Implementation Plan: AIJob Tracker Prebuild Roadmap

Track ID: `aijob-tracker-prebuild_20261013`
Created: 2026-10-13
Status: completed

## Overview
Implement remaining high-value capabilities from `AIJOB_TRACKER_PREBUILD_SUMMARY.txt` to complete Phase 3 (Pipeline & Reminders) and integrate Phase 4 (Resume Lab) & Phase 5 (Email Intelligence) into the unified architecture.

---

## Phase 1: Foundation & Prebuild Core
### Tasks
- [x] **Task 1.1**: Initialize React 19 + Express modular monolith with JWT authentication
- [x] **Task 1.2**: Set up MySQL database pooling and base tables (`users`, `job_applications`, `resume_analyses`, `community_salaries`)
- [x] **Task 1.3**: Implement Stitch-inspired High-Density Dashboard and theme engine (Dark/Light mode)

### Verification
- [x] **Verify 1.1**: User can log in with demo recruiter credentials; dark/light theme toggles cleanly.

---

## Phase 2: Job Discovery & Three-Record Separation
### Tasks
- [x] **Task 2.1**: Implement live aggregator ingestion (Arbeitnow & Remotive feeds)
- [x] **Task 2.2**: Implement public ATS board connectors (Greenhouse, Lever, Ashby)
- [x] **Task 2.3**: Enforce Three-Record Separation: Discovered (`job_postings`) vs Saved (`saved_jobs`) vs Applications (`applications`)
- [x] **Task 2.4**: Build "Mark as Applied" flow with idempotency and initial stage generation

### Verification
- [x] **Verify 2.1**: Browsing and bookmarking does not create application records; "Mark as Applied" creates exactly one application record.

---

## Phase 3: Pipeline Templates, Per-Job Stages & Invariants
### Tasks
- [x] **Task 3.1**: Complete full 17-table MySQL schema (`background_jobs`, `resumes`, `notifications`)
- [x] **Task 3.2**: Implement Pipeline Templates CRUD API (`/api/pipeline-templates`) and seed 3 standard templates
- [x] **Task 3.3**: Implement Application Stages Life-cycle API with atomic transaction advance & Single-Active-Stage invariant
- [x] **Task 3.4**: Implement Audit Log Undo endpoint (`POST /api/jobs/:id/undo`)
- [x] **Task 3.5**: Implement Job Round Suggestions & Evidence Panel API (`/api/jobs/:id/round-suggestions`)
- [x] **Task 3.6**: Implement In-App Notifications API (`/api/notifications`)

### Verification
- [x] **Verify 3.1**: Application stages can be edited/advanced; exactly one stage is active (`is_current = true`); undo restores previous stage state.

---

## Phase 4: Frontend Stage Controls & Evidence Panel Integration
### Tasks
- [x] **Task 4.1**: Upgrade `api.js` with pipeline templates, stage advance, round suggestions, undo, and notifications endpoints
- [x] **Task 4.2**: Upgrade `ApplicationDetailsModal.jsx` to render live `application_stages` with stage advancement buttons, timeline notes, and 1-click Undo
- [x] **Task 4.3**: Add Round Suggestions Evidence Panel with provenance badges (`[Company Source]`, `[Template]`, `[AI Suggestion]`)
- [x] **Task 4.4**: Add In-App Notification Center popover to Dashboard header (`NotificationDropdown.jsx`)

### Verification
- [x] **Verify 4.1**: User can advance interview rounds in modal, undo changes, inspect AI evidence, and view notification alerts.

---

## Phase 5: Verification & Production Polish
### Tasks
- [x] **Task 5.1**: Test end-to-end flow: Public board fetch -> Mark as Applied with template -> Advance round -> Undo change -> Check audit log
- [x] **Task 5.2**: Update `info.txt` master interview preparation playbook with new architecture implementations
