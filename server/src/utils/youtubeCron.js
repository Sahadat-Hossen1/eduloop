const cron = require('node-cron');
const axios = require('axios');
const Channel = require('../models/Channel');
const VideoCache = require('../models/VideoCache');
const Log = require('../models/Log');

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

const parseISODuration = (iso) => {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return { seconds: 0, formatted: '0:00' };
  const hours = parseInt(match[1] || 0, 10);
  const minutes = parseInt(match[2] || 0, 10);
  const seconds = parseInt(match[3] || 0, 10);
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;
  const pad = (n) => String(n).padStart(2, '0');
  const formatted = hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
  return { seconds: totalSeconds, formatted };
};

const syncChannelVideos = async (channel) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new Error('YOUTUBE_API_KEY is not configured');
  }

  let uploadsPlaylistId = channel.uploadsPlaylistId;
  if (!uploadsPlaylistId) {
    const isHandle = channel.youtubeChannelId.startsWith('@');
    const chParams = {
      part: 'contentDetails',
      key: apiKey,
      ...(isHandle
        ? { forHandle: channel.youtubeChannelId }
        : { id: channel.youtubeChannelId }),
    };
    const chRes = await axios.get(`${YOUTUBE_API_BASE}/channels`, {
      params: chParams,
    });
    const item = chRes.data.items?.[0];
    if (!item) return 0;
    uploadsPlaylistId = item.contentDetails.relatedPlaylists.uploads;
    channel.uploadsPlaylistId = uploadsPlaylistId;
  }

  const plRes = await axios.get(`${YOUTUBE_API_BASE}/playlistItems`, {
    params: { part: 'snippet', playlistId: uploadsPlaylistId, maxResults: 25, key: apiKey },
  });

  const videoIds = (plRes.data.items || []).map((i) => i.snippet.resourceId.videoId).filter(Boolean);
  if (videoIds.length === 0) return 0;

  const vidRes = await axios.get(`${YOUTUBE_API_BASE}/videos`, {
    params: { part: 'snippet,contentDetails,statistics', id: videoIds.join(','), key: apiKey },
  });

  let syncedCount = 0;
  for (const v of vidRes.data.items || []) {
    const { seconds, formatted } = parseISODuration(v.contentDetails.duration || '');
    const isShort = seconds > 0 && seconds <= 60;
    await VideoCache.findOneAndUpdate(
      { youtubeVideoId: v.id },
      {
        youtubeVideoId: v.id,
        channelId: channel.youtubeChannelId,
        channelTitle: v.snippet.channelTitle || channel.name,
        title: v.snippet.title,
        description: v.snippet.description || '',
        thumbnailUrl: v.snippet.thumbnails?.high?.url || v.snippet.thumbnails?.medium?.url || '',
        category: channel.category,
        tags: (v.snippet.tags || []).slice(0, 5),
        isShort,
        durationSeconds: seconds,
        durationFormatted: formatted,
        viewCount: parseInt(v.statistics?.viewCount || 0, 10),
        likeCount: parseInt(v.statistics?.likeCount || 0, 10),
        publishedAt: v.snippet.publishedAt,
      },
      { upsert: true, new: true }
    );
    syncedCount += 1;
  }

  channel.lastSyncedAt = new Date();
  await channel.save();
  return syncedCount;
};

const syncAllChannels = async () => {
  try {
    const channels = await Channel.find({ isActive: true });
    let total = 0;
    for (const ch of channels) {
      total += await syncChannelVideos(ch);
    }
    await Log.create({
      action: 'youtube_sync',
      status: 'success',
      message: `Synced ${total} videos across ${channels.length} channels`,
    });
    return { total, channels: channels.length };
  } catch (error) {
    await Log.create({
      action: 'youtube_sync',
      status: 'error',
      message: error.message,
    });
    throw error;
  }
};

const startYouTubeSyncCron = () => {
  // Runs every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    console.log('Running scheduled 6-hour YouTube metadata sync...');
    try {
      await syncAllChannels();
    } catch (err) {
      console.error('Scheduled YouTube sync failed:', err.message);
    }
  });
};

module.exports = { syncAllChannels, syncChannelVideos, startYouTubeSyncCron };
