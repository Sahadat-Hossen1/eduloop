const VideoCache = require('../models/VideoCache');
const User = require('../models/User');

const getVideos = async (req, res, next) => {
  try {
    const { category, search, isShort, limit = 24, page = 1 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Number(limit) || 24);
    const skipNum = (pageNum - 1) * limitNum;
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
      .skip(skipNum)
      .limit(limitNum);

    res.json({
      count: videos.length,
      page: pageNum,
      hasMore: videos.length === limitNum,
      videos,
    });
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

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const filterLast30Days = (history = []) => {
  const cutoff = Date.now() - THIRTY_DAYS_MS;
  return history
    .filter((item) => new Date(item.watchedAt).getTime() >= cutoff)
    .sort((a, b) => new Date(b.watchedAt) - new Date(a.watchedAt));
};

const recordWatchHistory = async (req, res, next) => {
  try {
    const {
      videoId,
      title,
      isShort = false,
      thumbnailUrl = '',
      channelTitle = '',
      progressSeconds = 0,
    } = req.body;
    const user = await User.findById(req.user._id);
    const recentHistory = filterLast30Days(user.watchHistory);
    const existingIndex = recentHistory.findIndex((item) => item.videoId === videoId);

    if (existingIndex > -1) {
      recentHistory[existingIndex].watchedAt = new Date();
      recentHistory[existingIndex].progressSeconds = progressSeconds;
      recentHistory[existingIndex].isShort = Boolean(isShort);
      if (thumbnailUrl) recentHistory[existingIndex].thumbnailUrl = thumbnailUrl;
      if (channelTitle) recentHistory[existingIndex].channelTitle = channelTitle;
    } else {
      recentHistory.unshift({
        videoId,
        title,
        isShort: Boolean(isShort),
        thumbnailUrl,
        channelTitle,
        progressSeconds,
        watchedAt: new Date(),
      });
    }

    user.watchHistory = recentHistory.slice(0, 200);
    await user.save();
    res.json({ watchHistory: user.watchHistory });
  } catch (error) {
    next(error);
  }
};

const getWatchHistory = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const recentHistory = filterLast30Days(user.watchHistory);
    res.json({ watchHistory: recentHistory });
  } catch (error) {
    next(error);
  }
};

const clearWatchHistory = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.watchHistory = [];
    await user.save();
    res.json({ watchHistory: [] });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getVideos,
  getVideoById,
  recordWatchHistory,
  getWatchHistory,
  clearWatchHistory,
};
