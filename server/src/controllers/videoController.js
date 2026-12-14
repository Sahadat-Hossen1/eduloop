const VideoCache = require('../models/VideoCache');
const User = require('../models/User');

const getVideos = async (req, res, next) => {
  try {
    const { category, search, isShort, limit = 24 } = req.query;
    const filter = {};

    if (category && category !== 'All') {
      filter.category = category;
    }
    if (typeof isShort !== 'undefined') {
      filter.isShort = isShort === 'true';
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
        { channelTitle: { $regex: search, $options: 'i' } },
      ];
    }

    const videos = await VideoCache.find(filter)
      .sort({ publishedAt: -1 })
      .limit(Number(limit));

    res.json({ count: videos.length, videos });
  } catch (error) {
    next(error);
  }
};

const getVideoById = async (req, res, next) => {
  try {
    const video = await VideoCache.findOne({ youtubeVideoId: req.params.id });
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }
    res.json({ video });
  } catch (error) {
    next(error);
  }
};

const recordWatchHistory = async (req, res, next) => {
  try {
    const { videoId, title, progressSeconds = 0 } = req.body;
    const user = await User.findById(req.user._id);
    const existingIndex = user.watchHistory.findIndex((item) => item.videoId === videoId);

    if (existingIndex > -1) {
      user.watchHistory[existingIndex].watchedAt = new Date();
      user.watchHistory[existingIndex].progressSeconds = progressSeconds;
    } else {
      user.watchHistory.unshift({ videoId, title, progressSeconds, watchedAt: new Date() });
      user.watchHistory = user.watchHistory.slice(0, 50);
    }

    await user.save();
    res.json({ watchHistory: user.watchHistory });
  } catch (error) {
    next(error);
  }
};

module.exports = { getVideos, getVideoById, recordWatchHistory };
