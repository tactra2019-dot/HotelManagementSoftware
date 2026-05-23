const express = require('express');
const router = express.Router();
const {
  getAdminTickets,
  getAdminTicketById,
  updateAdminTicketStatus,
  replyToAdminTicket,
  deleteAdminTicket,
} = require('../controllers/supportController');

const handlers = {
  getAdminTickets,
  getAdminTicketById,
  updateAdminTicketStatus,
  replyToAdminTicket,
  deleteAdminTicket,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`supportController.${name} is not a valid route handler`);
  }
});

router.get('/', getAdminTickets);
router.get('/:id', getAdminTicketById);
router.put('/:id/status', updateAdminTicketStatus);
router.put('/:id/reply', replyToAdminTicket);
router.delete('/:id', deleteAdminTicket);

module.exports = router;
