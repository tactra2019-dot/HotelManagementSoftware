const express = require('express');
const router = express.Router();

const guestPortalController = require('../controllers/guestPortalController');
const bookingController = require('../controllers/bookingController');
const supportController = require('../controllers/supportController');

const handlers = {
  getAvailableRooms: guestPortalController.getAvailableRooms,
  getMyStay: guestPortalController.getMyStay,
  createBooking: bookingController.createBooking,
  getMyInvoices: guestPortalController.getMyInvoices,
  getMyServiceRequests: guestPortalController.getMyServiceRequests,
  createServiceRequest: guestPortalController.createServiceRequest,
  getPaymentDue: guestPortalController.getPaymentDue,
  payGuestInvoices: guestPortalController.payGuestInvoices,
  getMySupportTickets: supportController.getMyTickets,
  createGuestTicket: supportController.createGuestTicket,
  getCheckIn: guestPortalController.getCheckIn,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`guestPortal route handler ${name} is not valid`);
  }
});

router.get('/rooms/available', guestPortalController.getAvailableRooms);
router.get('/my-stay', guestPortalController.getMyStay);
router.post('/bookings', bookingController.createBooking);
router.get('/invoices', guestPortalController.getMyInvoices);
router.get('/payments/due', guestPortalController.getPaymentDue);
router.post('/payments/pay', guestPortalController.payGuestInvoices);
router.get('/service-requests', guestPortalController.getMyServiceRequests);
router.post('/service-requests', guestPortalController.createServiceRequest);
router.get('/support', supportController.getMyTickets);
router.post('/support', supportController.createGuestTicket);
router.get('/check-in', guestPortalController.getCheckIn);

module.exports = router;
