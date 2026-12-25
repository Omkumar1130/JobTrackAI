const crypto = require('crypto');
const { getPool } = require('../config/db');

/**
 * Retrieve active reminders for the authenticated user
 */
async function getReminders(req, res) {
  try {
    const userId = req.user.id;
    const pool = getPool();

    // 1. Fetch user's reminders
    const [rows] = await pool.query(
      `SELECT r.*, a.company, a.role
       FROM reminders r
       LEFT JOIN job_applications a ON r.application_id = a.id
       WHERE r.user_id = ? AND r.status != 'completed'
       ORDER BY r.scheduled_at ASC`,
      [userId]
    );

    // If user has zero reminders, seed high-value initial reminders based on their active applications
    if (rows.length === 0) {
      const [apps] = await pool.query(
        `SELECT id, company, role, status FROM job_applications 
         WHERE user_id = ? AND status IN ('applied', 'interview', 'shortlisted') 
         LIMIT 3`,
        [userId]
      );

      const defaults = [
        {
          id: `rem_${crypto.randomUUID()}`,
          user_id: userId,
          application_id: apps[0]?.id || null,
          title: `Online Assessment prep for ${apps[0]?.company || 'CRED'} · 90 min coding challenge`,
          reminder_type: 'assessment_due',
          scheduled_at: new Date(Date.now() + 14 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' '),
          status: 'pending'
        },
        {
          id: `rem_${crypto.randomUUID()}`,
          user_id: userId,
          application_id: apps[1]?.id || null,
          title: `Technical Architecture Round with ${apps[1]?.company || 'Zepto'} Lead Architect`,
          reminder_type: 'interview_prep',
          scheduled_at: new Date(Date.now() + 28 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' '),
          status: 'pending'
        },
        {
          id: `rem_${crypto.randomUUID()}`,
          user_id: userId,
          application_id: apps[2]?.id || null,
          title: `Follow-up with recruiter for ${apps[2]?.company || 'Atlassian'} submission`,
          reminder_type: 'follow_up',
          scheduled_at: new Date(Date.now() + 72 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' '),
          status: 'pending'
        }
      ];

      for (const d of defaults) {
        await pool.query(
          `INSERT INTO reminders (id, user_id, application_id, title, reminder_type, scheduled_at, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [d.id, d.user_id, d.application_id, d.title, d.reminder_type, d.scheduled_at, d.status]
        );
      }

      const [seeded] = await pool.query(
        `SELECT r.*, a.company, a.role
         FROM reminders r
         LEFT JOIN job_applications a ON r.application_id = a.id
         WHERE r.user_id = ? AND r.status != 'completed'
         ORDER BY r.scheduled_at ASC`,
        [userId]
      );

      return res.json({ success: true, count: seeded.length, data: seeded });
    }

    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    console.error('[getReminders Error]:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve reminders.' });
  }
}

/**
 * Create a new reminder
 */
async function createReminder(req, res) {
  try {
    const userId = req.user.id;
    const { title, scheduled_at, application_id = null, reminder_type = 'custom' } = req.body;

    if (!title || !scheduled_at) {
      return res.status(400).json({ success: false, message: 'Title and scheduled_at are required.' });
    }

    const pool = getPool();
    const id = `rem_${crypto.randomUUID()}`;

    await pool.query(
      `INSERT INTO reminders (id, user_id, application_id, title, reminder_type, scheduled_at, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [id, userId, application_id, title.trim(), reminder_type, scheduled_at]
    );

    const [created] = await pool.query('SELECT * FROM reminders WHERE id = ?', [id]);
    res.status(201).json({ success: true, message: 'Reminder created successfully.', data: created[0] });
  } catch (err) {
    console.error('[createReminder Error]:', err);
    res.status(500).json({ success: false, message: 'Failed to create reminder.' });
  }
}

/**
 * Complete a reminder
 */
async function completeReminder(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const pool = getPool();

    const [result] = await pool.query(
      'UPDATE reminders SET status = "completed" WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Reminder not found.' });
    }

    res.json({ success: true, message: 'Reminder completed.' });
  } catch (err) {
    console.error('[completeReminder Error]:', err);
    res.status(500).json({ success: false, message: 'Failed to complete reminder.' });
  }
}

/**
 * Delete a reminder
 */
async function deleteReminder(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const pool = getPool();

    await pool.query('DELETE FROM reminders WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ success: true, message: 'Reminder deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete reminder.' });
  }
}

module.exports = {
  getReminders,
  createReminder,
  completeReminder,
  deleteReminder
};
