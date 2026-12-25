-- AIJob Tracker starter schema
-- Target: MySQL 8.0+. Review and version this as a migration before production.
-- IDs are application-generated UUID strings. Never store Clerk passwords here.

CREATE TABLE users (
  id CHAR(36) PRIMARY KEY,
  auth_provider VARCHAR(32) NOT NULL DEFAULT 'clerk',
  auth_subject VARCHAR(255) NOT NULL UNIQUE,
  email VARCHAR(320) NOT NULL,
  display_name VARCHAR(160) NULL,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE background_jobs (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NULL,
  job_type VARCHAR(100) NOT NULL,
  payload_json JSON NOT NULL,
  idempotency_key VARCHAR(255) NULL,
  status ENUM('queued','running','succeeded','failed','cancelled') NOT NULL DEFAULT 'queued',
  attempt_count INT UNSIGNED NOT NULL DEFAULT 0,
  max_attempts INT UNSIGNED NOT NULL DEFAULT 5,
  scheduled_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  locked_at DATETIME NULL,
  locked_by VARCHAR(120) NULL,
  last_error_code VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  finished_at DATETIME NULL,
  CONSTRAINT fk_background_jobs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_background_job_idempotency (job_type, idempotency_key),
  INDEX idx_background_jobs_due (status, scheduled_at),
  INDEX idx_background_jobs_stale_lock (status, locked_at)
) ENGINE=InnoDB;

CREATE TABLE job_sources (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  provider ENUM('manual','greenhouse','lever','ashby','rss','csv','email_alert','browser_capture') NOT NULL,
  display_name VARCHAR(180) NOT NULL,
  organization_name VARCHAR(180) NULL,
  board_identifier VARCHAR(255) NULL,
  config_json JSON NULL COMMENT 'Non-secret options only. Store secrets in a secret manager.',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sync_status ENUM('never_synced','queued','running','succeeded','partial','failed') NOT NULL DEFAULT 'never_synced',
  last_synced_at DATETIME NULL,
  last_error_code VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_job_sources_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_job_sources_user_enabled (user_id, enabled)
) ENGINE=InnoDB;

CREATE TABLE job_postings (
  id CHAR(36) PRIMARY KEY,
  source_id CHAR(36) NOT NULL,
  external_id VARCHAR(255) NULL,
  source_hash CHAR(64) NULL,
  company_name VARCHAR(220) NOT NULL,
  title VARCHAR(255) NOT NULL,
  location_text VARCHAR(255) NULL,
  workplace_type ENUM('onsite','hybrid','remote','unknown') NOT NULL DEFAULT 'unknown',
  employment_type VARCHAR(80) NULL,
  seniority VARCHAR(80) NULL,
  description_text LONGTEXT NULL,
  requirements_text LONGTEXT NULL,
  job_url TEXT NULL,
  apply_url TEXT NULL,
  salary_min DECIMAL(14,2) NULL,
  salary_max DECIMAL(14,2) NULL,
  salary_currency CHAR(3) NULL,
  source_posted_at DATETIME NULL,
  first_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  listing_status ENUM('open','closed','unknown') NOT NULL DEFAULT 'unknown',
  metadata_json JSON NULL,
  round_extraction_status ENUM('not_started','queued','running','succeeded','failed') NOT NULL DEFAULT 'not_started',
  round_extracted_at DATETIME NULL,
  round_extraction_error_code VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_job_postings_source FOREIGN KEY (source_id) REFERENCES job_sources(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_posting_source_external (source_id, external_id),
  INDEX idx_job_postings_company_title (company_name, title),
  INDEX idx_job_postings_status_seen (listing_status, last_seen_at),
  INDEX idx_job_postings_hash (source_hash)
) ENGINE=InnoDB;

CREATE TABLE job_round_suggestions (
  id CHAR(36) PRIMARY KEY,
  job_posting_id CHAR(36) NOT NULL,
  stage_key VARCHAR(80) NOT NULL,
  title VARCHAR(160) NOT NULL,
  sort_order INT NOT NULL,
  provenance ENUM('explicit_source','ai_suggested') NOT NULL,
  confidence DECIMAL(5,4) NULL,
  source_excerpt VARCHAR(1200) NULL,
  source_url TEXT NULL,
  model_provider VARCHAR(80) NULL,
  model_name VARCHAR(160) NULL,
  user_decision ENUM('undecided','accepted','dismissed') NOT NULL DEFAULT 'undecided',
  decided_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_job_round_suggestions_posting FOREIGN KEY (job_posting_id) REFERENCES job_postings(id) ON DELETE CASCADE,
  UNIQUE KEY uq_job_round_suggestion_order (job_posting_id, sort_order),
  INDEX idx_job_round_suggestion_decision (job_posting_id, user_decision)
) ENGINE=InnoDB;

CREATE TABLE saved_jobs (
  user_id CHAR(36) NOT NULL,
  job_posting_id CHAR(36) NOT NULL,
  saved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  dismissed_at DATETIME NULL,
  priority ENUM('low','normal','high') NOT NULL DEFAULT 'normal',
  notes TEXT NULL,
  PRIMARY KEY (user_id, job_posting_id),
  CONSTRAINT fk_saved_jobs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_saved_jobs_posting FOREIGN KEY (job_posting_id) REFERENCES job_postings(id) ON DELETE CASCADE,
  INDEX idx_saved_jobs_user_saved (user_id, saved_at)
) ENGINE=InnoDB;

CREATE TABLE pipeline_templates (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  role_family VARCHAR(100) NULL,
  company_match VARCHAR(180) NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_pipeline_templates_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_pipeline_template_name (user_id, name),
  INDEX idx_pipeline_template_match (user_id, role_family, company_match)
) ENGINE=InnoDB;

CREATE TABLE pipeline_template_stages (
  id CHAR(36) PRIMARY KEY,
  template_id CHAR(36) NOT NULL,
  stage_key VARCHAR(80) NOT NULL,
  title VARCHAR(160) NOT NULL,
  sort_order INT NOT NULL,
  optional_stage BOOLEAN NOT NULL DEFAULT FALSE,
  default_reminder_days INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_template_stages_template FOREIGN KEY (template_id) REFERENCES pipeline_templates(id) ON DELETE CASCADE,
  UNIQUE KEY uq_template_stage_order (template_id, sort_order),
  INDEX idx_template_stages_key (template_id, stage_key)
) ENGINE=InnoDB;

CREATE TABLE applications (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  job_posting_id CHAR(36) NULL,
  pipeline_template_id CHAR(36) NULL,
  company_name_snapshot VARCHAR(220) NOT NULL,
  title_snapshot VARCHAR(255) NOT NULL,
  job_url_snapshot TEXT NULL,
  apply_url_snapshot TEXT NULL,
  applied_at DATETIME NOT NULL,
  applied_via ENUM('career_site','referral','recruiter','campus','manual','other') NOT NULL DEFAULT 'manual',
  status ENUM('applied','interviewing','offer','rejected','withdrawn','closed') NOT NULL DEFAULT 'applied',
  status_reason VARCHAR(255) NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_applications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_applications_posting FOREIGN KEY (job_posting_id) REFERENCES job_postings(id) ON DELETE SET NULL,
  CONSTRAINT fk_applications_template FOREIGN KEY (pipeline_template_id) REFERENCES pipeline_templates(id) ON DELETE SET NULL,
  INDEX idx_applications_user_status (user_id, status, applied_at),
  INDEX idx_applications_user_company_title (user_id, company_name_snapshot, title_snapshot)
) ENGINE=InnoDB;

CREATE TABLE application_stages (
  id CHAR(36) PRIMARY KEY,
  application_id CHAR(36) NOT NULL,
  stage_key VARCHAR(80) NOT NULL,
  title VARCHAR(160) NOT NULL,
  sort_order INT NOT NULL,
  status ENUM('not_started','in_progress','completed','skipped') NOT NULL DEFAULT 'not_started',
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  provenance ENUM('explicit_source','template','ai_suggested','manual','email_detected') NOT NULL DEFAULT 'template',
  provenance_note VARCHAR(500) NULL,
  confidence DECIMAL(5,4) NULL,
  planned_at DATETIME NULL,
  scheduled_at DATETIME NULL,
  started_at DATETIME NULL,
  completed_at DATETIME NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_application_stages_application FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  UNIQUE KEY uq_application_stage_order (application_id, sort_order),
  INDEX idx_application_stages_current (application_id, is_current),
  INDEX idx_application_stages_status (application_id, status)
) ENGINE=InnoDB;

CREATE TABLE resumes (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT UNSIGNED NOT NULL,
  storage_key VARCHAR(512) NOT NULL,
  file_sha256 CHAR(64) NULL,
  extracted_text LONGTEXT NULL COMMENT 'Retain only as needed and according to user settings.',
  parse_status ENUM('pending','succeeded','failed') NOT NULL DEFAULT 'pending',
  parse_error_code VARCHAR(80) NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  CONSTRAINT fk_resumes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_resumes_user_active (user_id, deleted_at, created_at)
) ENGINE=InnoDB;

CREATE TABLE resume_analyses (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  resume_id CHAR(36) NOT NULL,
  job_posting_id CHAR(36) NULL,
  application_id CHAR(36) NULL,
  score DECIMAL(5,2) NULL,
  provider VARCHAR(80) NOT NULL,
  model_name VARCHAR(160) NOT NULL,
  schema_version VARCHAR(40) NOT NULL,
  prompt_version VARCHAR(40) NOT NULL,
  status ENUM('queued','running','succeeded','failed') NOT NULL DEFAULT 'queued',
  result_json JSON NULL,
  error_code VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  CONSTRAINT fk_resume_analyses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_resume_analyses_resume FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
  CONSTRAINT fk_resume_analyses_posting FOREIGN KEY (job_posting_id) REFERENCES job_postings(id) ON DELETE SET NULL,
  CONSTRAINT fk_resume_analyses_application FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL,
  INDEX idx_resume_analyses_user_created (user_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE email_connections (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  provider ENUM('gmail','microsoft') NOT NULL,
  external_account_id VARCHAR(255) NOT NULL,
  account_email VARCHAR(320) NOT NULL,
  granted_scopes JSON NOT NULL,
  secret_reference VARCHAR(512) NOT NULL COMMENT 'Reference to managed secret; not a raw OAuth token.',
  sync_cursor TEXT NULL COMMENT 'Gmail history ID or Graph delta link/cursor; treat as opaque.',
  selected_folder_or_label VARCHAR(255) NULL,
  connected_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_synced_at DATETIME NULL,
  watch_expires_at DATETIME NULL,
  status ENUM('active','needs_reauth','disconnected','error') NOT NULL DEFAULT 'active',
  last_error_code VARCHAR(80) NULL,
  CONSTRAINT fk_email_connections_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_email_connection_account (user_id, provider, external_account_id),
  INDEX idx_email_connections_user_status (user_id, status)
) ENGINE=InnoDB;

CREATE TABLE email_events (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  email_connection_id CHAR(36) NULL,
  provider_message_id VARCHAR(512) NOT NULL,
  provider_thread_id VARCHAR(512) NULL,
  sender_email VARCHAR(320) NULL,
  sender_domain VARCHAR(255) NULL,
  subject VARCHAR(500) NULL,
  received_at DATETIME NULL,
  minimal_snippet VARCHAR(1200) NULL,
  message_hash CHAR(64) NULL,
  category ENUM('application_confirmation','assessment_invitation','interview_invitation','next_round','rejection','offer','generic_update','unrelated','unknown') NOT NULL DEFAULT 'unknown',
  confidence DECIMAL(5,4) NULL,
  matched_application_id CHAR(36) NULL,
  suggested_stage_id CHAR(36) NULL,
  review_status ENUM('pending_review','auto_applied','user_accepted','ignored','unmatched') NOT NULL DEFAULT 'pending_review',
  evidence_json JSON NULL,
  processed_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_email_events_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_email_events_connection FOREIGN KEY (email_connection_id) REFERENCES email_connections(id) ON DELETE SET NULL,
  CONSTRAINT fk_email_events_application FOREIGN KEY (matched_application_id) REFERENCES applications(id) ON DELETE SET NULL,
  CONSTRAINT fk_email_events_stage FOREIGN KEY (suggested_stage_id) REFERENCES application_stages(id) ON DELETE SET NULL,
  UNIQUE KEY uq_email_provider_message (email_connection_id, provider_message_id),
  INDEX idx_email_events_user_review (user_id, review_status, received_at),
  INDEX idx_email_events_application (matched_application_id, received_at)
) ENGINE=InnoDB;

CREATE TABLE reminders (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  application_id CHAR(36) NULL,
  stage_id CHAR(36) NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NULL,
  reminder_type ENUM('follow_up','deadline','interview','custom') NOT NULL DEFAULT 'custom',
  scheduled_at DATETIME NOT NULL,
  status ENUM('scheduled','sent','completed','dismissed','failed') NOT NULL DEFAULT 'scheduled',
  idempotency_key VARCHAR(255) NULL,
  sent_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reminders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_reminders_application FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  CONSTRAINT fk_reminders_stage FOREIGN KEY (stage_id) REFERENCES application_stages(id) ON DELETE SET NULL,
  UNIQUE KEY uq_reminders_idempotency (user_id, idempotency_key),
  INDEX idx_reminders_due (status, scheduled_at),
  INDEX idx_reminders_user (user_id, scheduled_at)
) ENGINE=InnoDB;

CREATE TABLE notifications (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  reminder_id CHAR(36) NULL,
  notification_type VARCHAR(100) NOT NULL,
  channel ENUM('in_app','email','push') NOT NULL DEFAULT 'in_app',
  title VARCHAR(180) NOT NULL,
  body_text VARCHAR(1000) NULL,
  target_entity_type VARCHAR(80) NULL,
  target_entity_id CHAR(36) NULL,
  status ENUM('queued','delivered','read','failed','dismissed') NOT NULL DEFAULT 'queued',
  idempotency_key VARCHAR(255) NULL,
  scheduled_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  delivered_at DATETIME NULL,
  read_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_reminder FOREIGN KEY (reminder_id) REFERENCES reminders(id) ON DELETE SET NULL,
  UNIQUE KEY uq_notifications_idempotency (user_id, idempotency_key),
  INDEX idx_notifications_user_status (user_id, status, created_at),
  INDEX idx_notifications_due (status, scheduled_at)
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id CHAR(36) NOT NULL,
  action VARCHAR(100) NOT NULL,
  actor_type ENUM('user','system','email_ai','resume_ai','job_sync') NOT NULL,
  before_json JSON NULL,
  after_json JSON NULL,
  source_reference VARCHAR(512) NULL,
  request_id VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_audit_entity (entity_type, entity_id, created_at),
  INDEX idx_audit_user_created (user_id, created_at)
) ENGINE=InnoDB;

-- Implementation notes:
-- 1. Enforce user ownership and one-current-stage invariants in application services / transactions.
-- 2. Make Mark as Applied idempotent with a client idempotency key plus an active-duplicate check.
-- 3. If using MySQL FULLTEXT, add/test it in a later migration against real job descriptions.
-- 4. Review retention, hard-delete and audit retention policy before production.
