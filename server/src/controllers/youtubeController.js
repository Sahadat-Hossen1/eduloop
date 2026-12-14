const Channel = require('../models/Channel');
const VideoCache = require('../models/VideoCache');
const { syncAllChannels, syncChannelVideos } = require('../utils/youtubeCron');

const listChannels = async (req, res, next) => {
  try {
    const channels = await Channel.find().sort({ createdAt: -1 });
    res.json({ channels });
  } catch (error) {
    next(error);
  }
};

const addChannel = async (req, res, next) => {
  try {
    const { youtubeChannelId, name, category } = req.body;
    const channel = await Channel.create({ youtubeChannelId, name, category });
    res.status(201).json({ channel });
  } catch (error) {
    next(error);
  }
};

const deleteChannel = async (req, res, next) => {
  try {
    const channel = await Channel.findByIdAndDelete(req.params.id);
    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }
    const deletedVideos = await VideoCache.deleteMany({ channelId: channel.youtubeChannelId });
    res.json({
      message: 'Channel and its cached videos removed',
      deletedVideosCount: deletedVideos.deletedCount,
    });
  } catch (error) {
    next(error);
  }
};

const triggerSync = async (req, res, next) => {
  try {
    const result = await syncAllChannels();
    res.json({ message: 'YouTube sync completed', ...result });
  } catch (error) {
    next(error);
  }
};

const clearCachedVideos = async (req, res, next) => {
  try {
    const { channelId } = req.query;
    const filter = channelId ? { channelId } : {};
    const result = await VideoCache.deleteMany(filter);
    res.json({
      message: channelId
        ? `Cleared ${result.deletedCount} cached videos for channel ${channelId}`
        : `Cleared all ${result.deletedCount} cached videos`,
      deletedVideosCount: result.deletedCount,
    });
  } catch (error) {
    next(error);
  }
};

const listCachedChannels = async (req, res, next) => {
  try {
    const cachedChannels = await VideoCache.aggregate([
      {
        $group: {
          _id: '$channelId',
          channelTitle: { $first: '$channelTitle' },
          videoCount: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          channelId: '$_id',
          channelTitle: 1,
          videoCount: 1,
        },
      },
      { $sort: { channelTitle: 1 } },
    ]);
    res.json({ cachedChannels });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listChannels,
  addChannel,
  deleteChannel,
  triggerSync,
  clearCachedVideos,
  listCachedChannels,
};
