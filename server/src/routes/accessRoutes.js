const express = require('express');
const { createPass, listPasses, revokePass, verifyPass } = require('../controllers/accessController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/verify', verifyPass);
router.get('/passes', protect, authorizeRoles('admin', 'instructor'), listPasses);
router.post('/passes', protect, authorizeRoles('admin', 'instructor'), createPass);
router.delete('/passes/:id', protect, authorizeRoles('admin', 'instructor'), revokePass);

module.exports = router;
