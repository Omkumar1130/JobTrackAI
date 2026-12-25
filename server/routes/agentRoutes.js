const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const aiUsageLimitMiddleware = require('../middleware/aiUsageLimitMiddleware');
const {
  enhanceBullet,
  generateCoverLetter,
  generateInterviewPrep,
  saveAgentArtifact,
  getSavedArtifacts
} = require('../controllers/agentController');

router.use(authMiddleware);

router.post('/enhance-bullet', aiUsageLimitMiddleware, enhanceBullet);
router.post('/cover-letter', aiUsageLimitMiddleware, generateCoverLetter);
router.post('/interview-prep', aiUsageLimitMiddleware, generateInterviewPrep);
router.post('/artifacts', saveAgentArtifact);
router.get('/artifacts', getSavedArtifacts);

module.exports = router;
