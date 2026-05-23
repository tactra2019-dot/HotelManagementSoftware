const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

router.get('/stats', dashboardController.getStats);
router.get('/room-overview', dashboardController.getRoomOverview);
router.get('/recent-bookings', dashboardController.getRecentBookings);
router.get('/checkins-today', dashboardController.getCheckinsToday);

module.exports = router;
