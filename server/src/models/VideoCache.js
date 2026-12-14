const mongoose = require('mongoose');

const videoCacheSchema = new mongoose.Schema(
  {
    youtubeVideoId: { type: String, required: true, unique: true, index: true },
    channelId: { type: String, required: true, index: true },
    channelTitle: { type: String, default: 'SkillFlex' },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    thumbnailUrl: { type: String, required: true },
    category: {
      type: String,
      enum: ['Motivational', 'Gov Job', 'Tech Stack'],
      required: true,
      index: true,
    },
    tags: { type: [String], default: [] },
    isShort: { type: Boolean, default: false, index: true },
    durationSeconds: { type: Number, default: 0 },
    durationFormatted: { type: String, default: '0:00' },
    viewCount: { type: Number, default: 0 },
    likeCount: { type: Number, default: 0 },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('VideoCache', videoCacheSchema);
