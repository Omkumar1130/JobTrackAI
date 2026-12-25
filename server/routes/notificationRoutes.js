const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  getNotifications,
  markNotificationRead,
  dismissNotification
} = require('../controllers/notificationController');

router.use(authMiddleware);

router.get('/', getNotifications);
router.patch('/:id/read', markNotificationRead);
router.delete('/:id', dismissNotification);

module.exports = router;
