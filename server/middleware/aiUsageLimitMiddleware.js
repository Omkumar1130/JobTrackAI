const { getPool } = require('../config/db');
const { getPlatformAIStatus } = require('../services/aiProviderService');

async function aiUsageLimitMiddleware(req, res, next) {
  const mode = String(req.body?.ai_mode || 'platform').toLowerCase();
  if (!['platform', 'byok', 'local'].includes(mode)) {
    return res.status(400).json({ success: false, message: 'Unsupported AI billing mode.' });
  }
  if (mode === 'byok' || mode === 'local') return next();

  if (!getPlatformAIStatus().platformAvailable) {
    return res.status(503).json({
      success: false,
      message: 'JobTrack AI is not configured yet. Choose your own API key or contact the administrator.'
    });
  }

  const dailyLimit = Number.parseInt(process.env.PLATFORM_AI_DAILY_LIMIT || '20', 10);
  if (!Number.isInteger(dailyLimit) || dailyLimit < 1) {
    return res.status(500).json({ success: false, message: 'Platform AI usage limit is not configured correctly.' });
  }

  let connection;
  try {
    connection = await getPool().getConnection();
    await connection.beginTransaction();
    const usageDate = new Date().toISOString().slice(0, 10);

    await connection.query(
      'INSERT IGNORE INTO ai_usage_daily (user_id, usage_date, request_count) VALUES (?, ?, 0)',
      [req.user.id, usageDate]
    );
    const [rows] = await connection.query(
      'SELECT request_count FROM ai_usage_daily WHERE user_id = ? AND usage_date = ? FOR UPDATE',
      [req.user.id, usageDate]
    );
    if (rows.length === 0) throw new Error('AI usage row was not created.');
    const requestCount = rows[0].request_count;

    if (requestCount >= dailyLimit) {
      await connection.rollback();
      const secondsUntilUtcReset = Math.ceil(
        (Date.parse(`${usageDate}T00:00:00.000Z`) + 24 * 60 * 60 * 1000 - Date.now()) / 1000
      );
      res.set('Retry-After', String(Math.max(1, secondsUntilUtcReset)));
      return res.status(429).json({
        success: false,
        message: `Daily JobTrack AI limit reached (${dailyLimit} requests). Try again after the daily reset or use your own API key.`
      });
    }

    await connection.query(
      'UPDATE ai_usage_daily SET request_count = request_count + 1 WHERE user_id = ? AND usage_date = ?',
      [req.user.id, usageDate]
    );
    await connection.commit();
    return next();
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('[AI usage limit] Failed to reserve platform AI request.');
    return res.status(500).json({ success: false, message: 'Unable to verify platform AI usage allowance.' });
  } finally {
    if (connection) connection.release();
  }
}

module.exports = aiUsageLimitMiddleware;
