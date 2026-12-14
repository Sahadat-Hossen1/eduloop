const express = require('express');
const { register, login, logout, getMe, updateReminderSettings } = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.put('/reminder', protect, updateReminderSettings);

module.exports = router;
