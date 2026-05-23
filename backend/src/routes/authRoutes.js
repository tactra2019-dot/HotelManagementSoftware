const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

const handlers = {
  login: authController.login,
  registerGuest: authController.registerGuest,
};

Object.entries(handlers).forEach(([name, handler]) => {
  if (typeof handler !== 'function') {
    throw new Error(`authController.${name} is not a valid route handler`);
  }
});

router.post('/login', authController.login);
router.post('/register', authController.registerGuest);

module.exports = router;
