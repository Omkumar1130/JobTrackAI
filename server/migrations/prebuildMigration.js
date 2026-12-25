const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();

async function runPrebuildMigration(pool) {
  try {
    console.log('[Migration] Running Prebuild Architecture Schema Migration...');

    // 1. job_sources
    await pool.query(`
      CREATE TABLE IF NOT EXISTS job_sources (
        id VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL,
        provider ENUM('manual','greenhouse','lever','ashby','rss','csv','arbeitnow','remotive','email_alert','browser_capture') NOT NULL DEFAULT 'manual',
        display_name VARCHAR(180) NOT NULL,
        organization_name VARCHAR(180) NULL,
        board_identifier VARCHAR(255) NULL,
        config_json JSON NULL,
        enabled BOOLEAN NOT NULL DEFAULT TRUE,
        sync_status ENUM('never_synced','queued','running','succeeded','partial','failed') NOT NULL DEFAULT 'never_synced',
        last_synced_at DATETIME NULL,
        last_error_code VARCHAR(80) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_job_sources_user (user_id, enabled)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 2. job_postings (The Discovered Job Record)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS job_postings (
        id VARCHAR(64) PRIMARY KEY,
        source_id VARCHAR(64) NULL,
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
        salary_currency CHAR(3) DEFAULT 'INR',
        source_posted_at DATETIME NULL,
        first_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        listing_status ENUM('open','closed','unknown') NOT NULL DEFAULT 'open',
        metadata_json JSON NULL,
        round_extraction_status ENUM('not_started','queued','running','succeeded','failed') NOT NULL DEFAULT 'not_started',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_job_postings_comp (company_name, title),
        INDEX idx_job_postings_status (listing_status, last_seen_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 3. job_round_suggestions
    await pool.query(`
      CREATE TABLE IF NOT EXISTS job_round_suggestions (
        id VARCHAR(64) PRIMARY KEY,
        job_posting_id VARCHAR(64) NOT NULL,
        stage_key VARCHAR(80) NOT NULL,
        title VARCHAR(160) NOT NULL,
        sort_order INT NOT NULL,
        provenance ENUM('explicit_source','ai_suggested') NOT NULL,
        confidence DECIMAL(5,4) NULL,
        source_excerpt VARCHAR(1200) NULL,
        user_decision ENUM('undecided','accepted','dismissed') NOT NULL DEFAULT 'undecided',
        decided_at DATETIME NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (job_posting_id) REFERENCES job_postings(id) ON DELETE CASCADE,
        INDEX idx_suggestions_posting (job_posting_id, user_decision)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 4. saved_jobs (The Bookmarked Job Record)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS saved_jobs (
        user_id INT NOT NULL,
        job_posting_id VARCHAR(64) NOT NULL,
        saved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        priority ENUM('low','normal','high') NOT NULL DEFAULT 'normal',
        notes TEXT NULL,
        PRIMARY KEY (user_id, job_posting_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (job_posting_id) REFERENCES job_postings(id) ON DELETE CASCADE,
        INDEX idx_saved_jobs_user (user_id, saved_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 5. pipeline_templates & stages
    await pool.query(`
      CREATE TABLE IF NOT EXISTS pipeline_templates (
        id VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(120) NOT NULL,
        role_family VARCHAR(100) NULL,
        is_default BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS pipeline_template_stages (
        id VARCHAR(64) PRIMARY KEY,
        template_id VARCHAR(64) NOT NULL,
        stage_key VARCHAR(80) NOT NULL,
        title VARCHAR(160) NOT NULL,
        sort_order INT NOT NULL,
        optional_stage BOOLEAN NOT NULL DEFAULT FALSE,
        default_reminder_days INT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (template_id) REFERENCES pipeline_templates(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    try {
      await pool.query('ALTER TABLE pipeline_template_stages ADD COLUMN default_reminder_days INT NULL DEFAULT 0;');
    } catch (e) {}

    // 6. applications (The Active Intent Record: Created on 'Mark as Applied')
    await pool.query(`
      CREATE TABLE IF NOT EXISTS applications (
        id VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL,
        job_posting_id VARCHAR(64) NULL,
        pipeline_template_id VARCHAR(64) NULL,
        company_name_snapshot VARCHAR(220) NOT NULL,
        title_snapshot VARCHAR(255) NOT NULL,
        job_url_snapshot TEXT NULL,
        apply_url_snapshot TEXT NULL,
        applied_at DATETIME NOT NULL,
        applied_via ENUM('career_site','referral','recruiter','campus','manual','other') NOT NULL DEFAULT 'manual',
        status ENUM('applied','interviewing','offer','rejected','withdrawn','closed') NOT NULL DEFAULT 'applied',
        status_reason VARCHAR(255) NULL,
        notes TEXT NULL,
        salary_offered VARCHAR(100) NULL,
        ats_score INT DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_applications_user (user_id, status, applied_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 7. application_stages (Job-Specific Interview Rounds)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS application_stages (
        id VARCHAR(64) PRIMARY KEY,
        application_id VARCHAR(64) NOT NULL,
        stage_key VARCHAR(80) NOT NULL,
        title VARCHAR(160) NOT NULL,
        sort_order INT NOT NULL,
        status ENUM('not_started','in_progress','completed','skipped') NOT NULL DEFAULT 'not_started',
        is_current BOOLEAN NOT NULL DEFAULT FALSE,
        provenance ENUM('explicit_source','template','ai_suggested','manual','email_detected') NOT NULL DEFAULT 'template',
        confidence DECIMAL(5,4) NULL,
        scheduled_at DATETIME NULL,
        completed_at DATETIME NULL,
        notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
        INDEX idx_stages_app (application_id, sort_order)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 8. email_connections
    await pool.query(`
      CREATE TABLE IF NOT EXISTS email_connections (
        id VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL,
        provider ENUM('gmail','microsoft','simulated') NOT NULL,
        account_email VARCHAR(320) NOT NULL,
        granted_scopes JSON NULL,
        sync_cursor TEXT NULL,
        status ENUM('active','needs_reauth','disconnected','error') NOT NULL DEFAULT 'active',
        last_synced_at DATETIME NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 9. email_events (Recruitment Email Intelligence Review Queue)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS email_events (
        id VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL,
        email_connection_id VARCHAR(64) NULL,
        provider_message_id VARCHAR(255) NOT NULL,
        sender_email VARCHAR(320) NULL,
        sender_domain VARCHAR(255) NULL,
        subject VARCHAR(500) NULL,
        received_at DATETIME NULL,
        minimal_snippet VARCHAR(1200) NULL,
        category ENUM('application_confirmation','assessment_invitation','interview_invitation','next_round','rejection','offer','generic_update','unrelated','unknown') NOT NULL DEFAULT 'unknown',
        confidence DECIMAL(5,4) NULL,
        matched_application_id VARCHAR(64) NULL,
        suggested_stage_title VARCHAR(160) NULL,
        review_status ENUM('pending_review','auto_applied','user_accepted','ignored','unmatched') NOT NULL DEFAULT 'pending_review',
        evidence_json JSON NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_email_events_review (user_id, review_status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 10. reminders
    await pool.query(`
      CREATE TABLE IF NOT EXISTS reminders (
        id VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL,
        application_id VARCHAR(64) NULL,
        title VARCHAR(180) NOT NULL,
        reminder_type VARCHAR(64) NOT NULL DEFAULT 'custom',
        scheduled_at DATETIME NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'scheduled',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_reminders_due (status, scheduled_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 11. audit_logs (Append-Only Traceability)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL,
        entity_type VARCHAR(80) NOT NULL,
        entity_id VARCHAR(64) NOT NULL,
        action VARCHAR(100) NOT NULL,
        actor_type ENUM('user','system','email_ai','resume_ai','job_sync') NOT NULL,
        before_json JSON NULL,
        after_json JSON NULL,
        source_reference VARCHAR(512) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_audit_user (user_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 12. background_jobs (Durable Async Worker Queue)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS background_jobs (
        id VARCHAR(64) PRIMARY KEY,
        user_id INT NULL,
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
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_background_jobs_due (status, scheduled_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS ai_usage_daily (
        user_id INT NOT NULL,
        usage_date DATE NOT NULL,
        request_count INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, usage_date),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 13. resumes (Canonical File Storage & Metadata)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS resumes (
        id VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL,
        original_filename VARCHAR(255) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_size_bytes BIGINT UNSIGNED NOT NULL,
        storage_key VARCHAR(512) NOT NULL,
        file_sha256 CHAR(64) NULL,
        extracted_text LONGTEXT NULL,
        parse_status ENUM('pending','succeeded','failed') NOT NULL DEFAULT 'pending',
        parse_error_code VARCHAR(80) NULL,
        is_default BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at DATETIME NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_resumes_user (user_id, deleted_at, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 14. notifications (In-App Notification Center)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id VARCHAR(64) PRIMARY KEY,
        user_id INT NOT NULL,
        reminder_id VARCHAR(64) NULL,
        notification_type VARCHAR(100) NOT NULL,
        channel ENUM('in_app','email','push') NOT NULL DEFAULT 'in_app',
        title VARCHAR(180) NOT NULL,
        body_text VARCHAR(1000) NULL,
        target_entity_type VARCHAR(80) NULL,
        target_entity_id VARCHAR(64) NULL,
        status ENUM('queued','delivered','read','failed','dismissed') NOT NULL DEFAULT 'delivered',
        idempotency_key VARCHAR(255) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_notifications_user (user_id, status, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Ensure application_uuid column exists on job_applications
    try {
      await pool.query('ALTER TABLE job_applications ADD COLUMN application_uuid VARCHAR(64) NULL;');
    } catch (e) {
      // Column already exists
    }

    console.log('[Migration] All Prebuild Architecture tables created successfully.');
  } catch (err) {
    console.error('[Migration Error]:', err.message);
    throw err;
  }
}

module.exports = { runPrebuildMigration };
