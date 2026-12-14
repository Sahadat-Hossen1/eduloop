const mongoose = require('mongoose');

const guestPassSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, unique: true, index: true },
    label: { type: String, trim: true, maxlength: 100, default: 'Friend Pass' },
    expiresAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('GuestPass', guestPassSchema);
