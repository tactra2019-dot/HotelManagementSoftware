const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

const handlers = {
  getStats: dashboardController.getStats,
  getRoomOverview: dashboardController.getRoomOverview,
  getRecentBookings: dashboardController.getRecentBookings,
  getCheckinsToday: dashboardController.getCheckinsToday,
  getConciergePriority: dashboardController.getConciergePriority,
  assignConciergePriority: dashboardController.assignConciergePriority,
  dismissConciergePriority: dashboardController.dismissConciergePriority,
  getHousekeepingStatus: dashboardController.getHousekeepingStatus,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`dashboardController.${name} is not a valid route handler`);
  }
});

router.get('/stats', dashboardController.getStats);
router.get('/room-overview', dashboardController.getRoomOverview);
router.get('/recent-bookings', dashboardController.getRecentBookings);
router.get('/checkins-today', dashboardController.getCheckinsToday);
router.get('/concierge-priority', dashboardController.getConciergePriority);
router.patch('/concierge-priority/:id/assign', dashboardController.assignConciergePriority);
router.patch('/concierge-priority/:id/dismiss', dashboardController.dismissConciergePriority);
router.get('/housekeeping-status', dashboardController.getHousekeepingStatus);

module.exports = router;
