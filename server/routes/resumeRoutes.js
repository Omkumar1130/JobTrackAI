const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const authMiddleware = require('../middleware/authMiddleware');
const aiUsageLimitMiddleware = require('../middleware/aiUsageLimitMiddleware');
const {
  analyzeResume,
  getSavedAnalyses,
  deleteAnalysis
} = require('../controllers/resumeController');

router.use(authMiddleware);

router.post('/analyze', upload.single('resume_file'), aiUsageLimitMiddleware, analyzeResume);
router.get('/history', getSavedAnalyses);
router.delete('/:id', deleteAnalysis);

module.exports = router;
