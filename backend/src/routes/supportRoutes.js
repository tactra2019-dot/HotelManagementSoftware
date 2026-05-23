const express = require('express');
const router = express.Router();
const {
  getMyTickets,
  createGuestTicket,
} = require('../controllers/supportController');

const handlers = { getMyTickets, createGuestTicket };
Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`supportController.${name} is not a valid route handler`);
  }
});

router.get('/my', getMyTickets);
router.post('/', createGuestTicket);

module.exports = router;
