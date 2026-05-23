const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');

const handlers = {
  getRevenueThisWeek: analyticsController.getRevenueThisWeek,
  getRevenueLast7Days: analyticsController.getRevenueLast7Days,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`analyticsController.${name} is not a valid route handler`);
  }
});

router.get('/revenue-this-week', analyticsController.getRevenueThisWeek);
router.get('/revenue-last-7-days', analyticsController.getRevenueLast7Days);

module.exports = router;
