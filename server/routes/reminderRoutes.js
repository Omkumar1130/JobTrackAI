const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  getReminders,
  createReminder,
  completeReminder,
  deleteReminder
} = require('../controllers/reminderController');

router.use(authMiddleware);

router.get('/', getReminders);
router.post('/', createReminder);
router.patch('/:id/complete', completeReminder);
router.delete('/:id', deleteReminder);

module.exports = router;
