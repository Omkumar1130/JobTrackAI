const express = require('express');
const router = express.Router();
const {
  getAllJobs,
  getJobById,
  createJob,
  updateJob,
  updateJobStatus,
  deleteJob,
  getUpcomingDeadlines,
  getDiscoverJobs,
  saveJob,
  unsaveJob,
  getSavedJobs,
  markJobAsApplied,
  getApplicationStages,
  updateApplicationStage,
  addApplicationStage,
  undoLastChange,
  getJobRoundSuggestions,
  updateJobRoundSuggestion,
  updateApplicationRounds,
  getApplicationAuditLogs,
  getPublicBoardJobs
} = require('../controllers/jobController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

// Discovery & Three-Record Lifecycle Routes (Prebuild Architecture)
router.get('/discover', getDiscoverJobs);
router.get('/public-board', getPublicBoardJobs);
router.get('/saved', getSavedJobs);
router.post('/save', saveJob);
router.delete('/save/:jobId', unsaveJob);
router.post('/mark-applied', markJobAsApplied);

// Application Stages & Invariants (Phase 3 Prebuild Lifecycle)
router.get('/:id/stages', getApplicationStages);
router.post('/:id/stages', addApplicationStage);
router.patch('/:id/stages/:stageId', updateApplicationStage);
router.post('/:id/undo', undoLastChange);

// Round Suggestions & Evidence Panel
router.get('/:id/round-suggestions', getJobRoundSuggestions);
router.patch('/:id/round-suggestions/:suggestionId', updateJobRoundSuggestion);

// Core Kanban & Application Details Routes
router.get('/', getAllJobs);
router.get('/deadlines', getUpcomingDeadlines);
router.get('/:id', getJobById);
router.post('/', createJob);
router.put('/:id', updateJob);
router.patch('/:id/status', updateJobStatus);
router.patch('/:id/rounds', updateApplicationRounds);
router.get('/:id/audit', getApplicationAuditLogs);
router.delete('/:id', deleteJob);

module.exports = router;
