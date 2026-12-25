const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { getPlatformAIStatus } = require('../services/aiProviderService');

router.use(authMiddleware);

router.get('/config', (req, res) => {
  res.json({
    success: true,
    data: getPlatformAIStatus()
  });
});

module.exports = router;
