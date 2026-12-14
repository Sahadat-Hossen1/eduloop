const mongoose = require('mongoose');

const channelSchema = new mongoose.Schema(
  {
    youtubeChannelId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Motivational', 'Gov Job', 'Tech Stack'],
      required: true,
    },
    uploadsPlaylistId: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    lastSyncedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Channel', channelSchema);
