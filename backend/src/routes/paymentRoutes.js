const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');

const handlers = {
  getInvoices: invoiceController.getInvoices,
  getMyInvoices: invoiceController.getMyInvoices,
  getInvoiceSummary: invoiceController.getInvoiceSummary,
  updateInvoice: invoiceController.updateInvoice,
  markInvoicePaid: invoiceController.markInvoicePaid,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`invoiceController.${name} is not a valid payment route handler`);
  }
});

router.get('/', invoiceController.getInvoices);
router.get('/me', invoiceController.getMyInvoices);
router.get('/summary', invoiceController.getInvoiceSummary);
router.put('/:id', invoiceController.updateInvoice);
router.patch('/:id', invoiceController.updateInvoice);
router.put('/:id/pay', invoiceController.markInvoicePaid);

module.exports = router;
