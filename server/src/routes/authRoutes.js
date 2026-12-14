const express = require('express');
const {
  register,
  login,
  logout,
  getMe,
  updateReminderSettings,
  listDevices,
  revokeDevice,
  revokeOtherDevices,
} = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.put('/reminder', protect, updateReminderSettings);
router.get('/devices', protect, listDevices);
router.delete('/devices', protect, revokeOtherDevices);
router.delete('/devices/:id', protect, revokeDevice);

module.exports = router;
