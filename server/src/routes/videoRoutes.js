const express = require('express');
const { getVideos, getVideoById, recordWatchHistory } = require('../controllers/videoController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/', getVideos);
router.get('/:id', getVideoById);
router.post('/history', protect, recordWatchHistory);

module.exports = router;
