const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');

const handlers = {
  getServiceRequests: serviceController.getServiceRequests,
  createServiceRequest: serviceController.createServiceRequest,
  updateServiceRequest: serviceController.updateServiceRequest,
  completeServiceRequest: serviceController.completeServiceRequest,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`serviceController.${name} is not a valid concierge route handler`);
  }
});

router.get('/', serviceController.getServiceRequests);
router.post('/', serviceController.createServiceRequest);
router.put('/:id', serviceController.updateServiceRequest);
router.patch('/:id', serviceController.updateServiceRequest);
router.put('/:id/complete', serviceController.completeServiceRequest);

module.exports = router;
