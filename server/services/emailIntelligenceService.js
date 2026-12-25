const crypto = require('crypto');
const { getPool } = require('../config/db');

class EmailIntelligenceService {
  /**
   * Get user's email review queue (pending events)
   */
  static async getReviewQueue(userId) {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT * FROM email_events 
       WHERE user_id = ? AND review_status = 'pending_review'
       ORDER BY received_at DESC, created_at DESC`,
      [userId]
    );

    // If queue is empty, auto-seed 2 realistic pending recruitment notifications for demonstration
    if (rows.length === 0) {
      return await EmailIntelligenceService.seedSimulatedEvents(userId);
    }

    return rows;
  }

  /**
   * Seed realistic recruitment emails for testing & review
   */
  static async seedSimulatedEvents(userId) {
    const pool = getPool();

    const sampleEvents = [
      {
        id: `em_${crypto.randomUUID()}`,
        user_id: userId,
        provider_message_id: 'msg_cred_oa_9921',
        sender_email: 'hiring-noreply@cred.club',
        sender_domain: 'cred.club',
        subject: 'Invitation to Online Technical Assessment — Backend Engineer at CRED',
        received_at: new Date(Date.now() - 3600 * 1000 * 4).toISOString().slice(0, 19).replace('T', ' '),
        minimal_snippet: 'Dear Candidate, thank you for your application. You are invited to complete the 90-minute algorithmic problem solving assessment on HackerRank. Please complete before the deadline.',
        category: 'assessment_invitation',
        confidence: 0.96,
        suggested_stage_title: 'HackerRank Online Assessment',
        review_status: 'pending_review',
        evidence_json: JSON.stringify({
          company: 'CRED',
          role: 'Backend Engineer',
          duration: '90 minutes',
          deadline_hours: 14,
          platform: 'HackerRank'
        })
      },
      {
        id: `em_${crypto.randomUUID()}`,
        user_id: userId,
        provider_message_id: 'msg_zepto_rnd2_4821',
        sender_email: 'talent@zepto.in',
        sender_domain: 'zepto.in',
        subject: 'Zepto Interview Confirmation: Tech Round 2 (System Design)',
        received_at: new Date(Date.now() - 3600 * 1000 * 12).toISOString().slice(0, 19).replace('T', ' '),
        minimal_snippet: 'Hi Aman, your Round 2 System Design discussion with our Lead Architect has been scheduled for tomorrow at 3:00 PM IST via Google Meet.',
        category: 'interview_invitation',
        confidence: 0.94,
        suggested_stage_title: 'System Design with Lead Architect',
        review_status: 'pending_review',
        evidence_json: JSON.stringify({
          company: 'Zepto',
          role: 'SDE-1',
          scheduled_time: 'Tomorrow 3:00 PM',
          interviewer: 'Lead Architect',
          round: 'Round 2'
        })
      }
    ];

    for (const ev of sampleEvents) {
      await pool.query(
        `INSERT IGNORE INTO email_events 
          (id, user_id, provider_message_id, sender_email, sender_domain, subject, received_at, minimal_snippet, category, confidence, suggested_stage_title, review_status, evidence_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          ev.id,
          ev.user_id,
          ev.provider_message_id,
          ev.sender_email,
          ev.sender_domain,
          ev.subject,
          ev.received_at,
          ev.minimal_snippet,
          ev.category,
          ev.confidence,
          ev.suggested_stage_title,
          ev.review_status,
          ev.evidence_json
        ]
      );
    }

    const [created] = await pool.query(
      `SELECT * FROM email_events WHERE user_id = ? AND review_status = 'pending_review'`,
      [userId]
    );
    return created;
  }

  /**
   * Accept an email event: updates application stage and writes audit log
   */
  static async acceptEvent(userId, eventId) {
    const pool = getPool();
    const [events] = await pool.query(
      `SELECT * FROM email_events WHERE id = ? AND user_id = ?`,
      [eventId, userId]
    );

    if (events.length === 0) {
      throw new Error('Email event not found.');
    }

    const event = events[0];
    const evidence = typeof event.evidence_json === 'string' ? JSON.parse(event.evidence_json || '{}') : (event.evidence_json || {});
    const targetCompany = evidence.company || 'Company';

    // 1. Mark event as user_accepted
    await pool.query(
      `UPDATE email_events SET review_status = 'user_accepted' WHERE id = ?`,
      [eventId]
    );

    // 2. Find matching job application in job_applications table to update status
    const [matchingJobs] = await pool.query(
      `SELECT id, company, role, status FROM job_applications 
       WHERE user_id = ? AND company LIKE ? LIMIT 1`,
      [userId, `%${targetCompany}%`]
    );

    let updatedJob = null;
    if (matchingJobs.length > 0) {
      const job = matchingJobs[0];
      const newStatus = event.category === 'offer' ? 'offer' : (event.category === 'rejection' ? 'rejected' : 'interview');
      
      await pool.query(
        `UPDATE job_applications SET status = ? WHERE id = ?`,
        [newStatus, job.id]
      );
      updatedJob = { ...job, status: newStatus };
    }

    // 3. Write immutable audit log
    const auditId = `aud_${crypto.randomUUID()}`;
    await pool.query(
      `INSERT INTO audit_logs 
        (id, user_id, entity_type, entity_id, action, actor_type, before_json, after_json, source_reference)
       VALUES (?, ?, 'email_event', ?, 'accept_event', 'user', ?, ?, ?)`,
      [
        auditId,
        userId,
        eventId,
        JSON.stringify({ status: 'pending_review' }),
        JSON.stringify({ status: 'user_accepted', appliedToJob: updatedJob }),
        `Email from ${event.sender_email}: ${event.subject}`
      ]
    );

    return { success: true, eventId, updatedJob };
  }

  /**
   * Dismiss an email event
   */
  static async dismissEvent(userId, eventId) {
    const pool = getPool();
    await pool.query(
      `UPDATE email_events SET review_status = 'ignored' WHERE id = ? AND user_id = ?`,
      [eventId, userId]
    );
    return { success: true, eventId };
  }
}

module.exports = EmailIntelligenceService;
