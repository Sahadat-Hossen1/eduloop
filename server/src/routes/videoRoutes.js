const express = require('express');
const {
  getVideos,
  getVideoById,
  recordWatchHistory,
  getWatchHistory,
  clearWatchHistory,
} = require('../controllers/videoController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/', getVideos);
router.get('/history', protect, getWatchHistory);
router.post('/history', protect, recordWatchHistory);
router.delete('/history', protect, clearWatchHistory);
router.get('/:id', getVideoById);

module.exports = router;
