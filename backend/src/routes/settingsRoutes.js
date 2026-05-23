const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');

const handlers = {
  getMySettings: settingsController.getMySettings,
  updateMySettings: settingsController.updateMySettings,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`settingsController.${name} is not a valid route handler`);
  }
});

router.get('/me', settingsController.getMySettings);
router.put('/me', settingsController.updateMySettings);

// Backward-compatible aliases; these still use req.user.UserID and never update
// the legacy/global settings row.
router.get('/', settingsController.getMySettings);
router.put('/', settingsController.updateMySettings);

module.exports = router;
