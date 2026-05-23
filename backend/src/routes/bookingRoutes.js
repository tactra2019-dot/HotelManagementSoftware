const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');

const handlers = {
  getAllBookings: bookingController.getAllBookings,
  getMyBookings: bookingController.getMyBookings,
  createBooking: bookingController.createBooking,
  checkinBooking: bookingController.checkinBooking,
  checkoutBooking: bookingController.checkoutBooking,
  updateBookingStatus: bookingController.updateBookingStatus,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`bookingController.${name} is not a valid route handler`);
  }
});

router.get('/', bookingController.getAllBookings);
router.get('/me', bookingController.getMyBookings);
router.post('/', bookingController.createBooking);
router.put('/:id/checkin', bookingController.checkinBooking);
router.put('/:id/checkout', bookingController.checkoutBooking);
router.put('/:id/status', bookingController.updateBookingStatus); // Explicitly mapping PUT /:id/status

module.exports = router;
