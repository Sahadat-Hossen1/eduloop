const express = require('express');
const {
  listChannels,
  addChannel,
  deleteChannel,
  triggerSync,
  clearCachedVideos,
  listCachedChannels,
} = require('../controllers/youtubeController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/channels', protect, authorizeRoles('admin', 'instructor'), listChannels);
router.post('/channels', protect, authorizeRoles('admin'), addChannel);
router.delete('/channels/:id', protect, authorizeRoles('admin'), deleteChannel);
router.post('/sync', protect, authorizeRoles('admin'), triggerSync);
router.delete('/cache', protect, authorizeRoles('admin'), clearCachedVideos);
router.get('/cache/channels', protect, authorizeRoles('admin'), listCachedChannels);

module.exports = router;
