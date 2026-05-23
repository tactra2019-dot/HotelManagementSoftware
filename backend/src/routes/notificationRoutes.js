const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');

const handlers = {
  getNotifications: notificationController.getNotifications,
  markAllAsRead: notificationController.markAllAsRead,
  markAsRead: notificationController.markAsRead,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`notificationController.${name} is not a valid route handler`);
  }
});

router.get('/', notificationController.getNotifications);
router.put('/read-all', notificationController.markAllAsRead);
router.put('/:id/read', notificationController.markAsRead);

module.exports = router;
