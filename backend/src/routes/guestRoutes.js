const express = require('express');
const router = express.Router();
const guestController = require('../controllers/guestController');

const handlers = {
  getGuests: guestController.getGuests,
  getMyGuestProfile: guestController.getMyGuestProfile,
  createGuest: guestController.createGuest,
  updateGuest: guestController.updateGuest,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`guestController.${name} is not a valid route handler`);
  }
});

router.get('/', guestController.getGuests);
router.get('/me', guestController.getMyGuestProfile);
router.post('/', guestController.createGuest);
router.put('/:id', guestController.updateGuest);
router.patch('/:id', guestController.updateGuest);

module.exports = router;
