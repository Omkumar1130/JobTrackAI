const { getPool } = require('../config/db');
const crypto = require('crypto');

async function getNotifications(req, res) {
  try {
    const userId = req.user.id;
    const pool = getPool();

    // 1. Check for due reminders and auto-synthesize notifications if needed
    const [dueReminders] = await pool.query(
      `SELECT r.*, a.company, a.role 
       FROM reminders r
       LEFT JOIN job_applications a ON r.application_id = a.id
       WHERE r.user_id = ? AND r.status = 'scheduled' AND r.scheduled_at <= DATE_ADD(NOW(), INTERVAL 24 HOUR)
       LIMIT 5`,
      [userId]
    );

    for (const rem of dueReminders) {
      const idempotencyKey = `notif_rem_${rem.id}`;
      const [existing] = await pool.query(
        'SELECT id FROM notifications WHERE user_id = ? AND idempotency_key = ? LIMIT 1',
        [userId, idempotencyKey]
      );

      if (existing.length === 0) {
        const notifId = `notif_${crypto.randomUUID()}`;
        const companyStr = rem.company ? ` for ${rem.company}` : '';
        await pool.query(
          `INSERT INTO notifications (id, user_id, reminder_id, notification_type, channel, title, body_text, target_entity_type, target_entity_id, status, idempotency_key)
           VALUES (?, ?, ?, 'reminder_due', 'in_app', ?, ?, 'reminder', ?, 'delivered', ?)`,
          [
            notifId,
            userId,
            rem.id,
            rem.title,
            `Action deadline due soon${companyStr}. Check your timeline.`,
            rem.id,
            idempotencyKey
          ]
        );
      }
    }

    // 2. Fetch notifications
    const [rows] = await pool.query(
      `SELECT * FROM notifications 
       WHERE user_id = ? AND status != 'dismissed'
       ORDER BY created_at DESC LIMIT 25`,
      [userId]
    );

    const unreadCount = rows.filter((r) => r.status === 'delivered').length;

    res.json({ success: true, count: rows.length, unread_count: unreadCount, data: rows });
  } catch (err) {
    console.error('[getNotifications Error]:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve notifications.' });
  }
}

async function markNotificationRead(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const pool = getPool();

    if (id === 'all') {
      await pool.query("UPDATE notifications SET status = 'read' WHERE user_id = ? AND status = 'delivered'", [userId]);
      return res.json({ success: true, message: 'All notifications marked as read.' });
    }

    await pool.query("UPDATE notifications SET status = 'read' WHERE id = ? AND user_id = ?", [id, userId]);
    res.json({ success: true, message: 'Notification marked as read.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update notification.' });
  }
}

async function dismissNotification(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const pool = getPool();

    await pool.query("UPDATE notifications SET status = 'dismissed' WHERE id = ? AND user_id = ?", [id, userId]);
    res.json({ success: true, message: 'Notification dismissed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to dismiss notification.' });
  }
}

module.exports = {
  getNotifications,
  markNotificationRead,
  dismissNotification
};
