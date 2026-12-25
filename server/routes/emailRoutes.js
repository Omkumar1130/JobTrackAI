const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const EmailIntelligenceService = require('../services/emailIntelligenceService');

router.use(authMiddleware);

// GET /api/email/events - Get user's pending email review queue
router.get('/events', async (req, res) => {
  try {
    const userId = req.user.id;
    const events = await EmailIntelligenceService.getReviewQueue(userId);
    res.json({ success: true, count: events.length, data: events });
  } catch (err) {
    console.error('[getEmailEvents Error]:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve email events.' });
  }
});

// POST /api/email/events/:id/accept - User accepts email update
router.post('/events/:id/accept', async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await EmailIntelligenceService.acceptEvent(userId, req.params.id);
    res.json({ success: true, message: 'Recruitment event accepted and applied to pipeline!', data: result });
  } catch (err) {
    console.error('[acceptEmailEvent Error]:', err);
    res.status(500).json({ success: false, message: err.message || 'Failed to accept event.' });
  }
});

// POST /api/email/events/:id/dismiss - User ignores email update
router.post('/events/:id/dismiss', async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await EmailIntelligenceService.dismissEvent(userId, req.params.id);
    res.json({ success: true, message: 'Email event dismissed.', data: result });
  } catch (err) {
    console.error('[dismissEmailEvent Error]:', err);
    res.status(500).json({ success: false, message: 'Failed to dismiss event.' });
  }
});

// POST /api/email/simulate - Force generate simulated recruitment emails for testing
router.post('/simulate', async (req, res) => {
  try {
    const userId = req.user.id;
    const events = await EmailIntelligenceService.seedSimulatedEvents(userId);
    res.json({ success: true, message: 'Simulated recruitment emails queued.', data: events });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to simulate email events.' });
  }
});

module.exports = router;
