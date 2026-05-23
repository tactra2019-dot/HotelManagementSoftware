const express = require('express');
const router = express.Router();
const adminBookingController = require('../controllers/adminBookingController');

const handlers = {
  getAdminBookings: adminBookingController.getAdminBookings,
  getAdminBookingById: adminBookingController.getAdminBookingById,
  updateAdminBookingStatus: adminBookingController.updateAdminBookingStatus,
  deleteAdminBooking: adminBookingController.deleteAdminBooking,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`adminBookingController.${name} is not a valid route handler`);
  }
});

router.get('/', adminBookingController.getAdminBookings);
router.get('/:id', adminBookingController.getAdminBookingById);
router.put('/:id/status', adminBookingController.updateAdminBookingStatus);
router.delete('/:id', adminBookingController.deleteAdminBooking);

module.exports = router;
