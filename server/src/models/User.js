const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const watchHistorySchema = new mongoose.Schema(
  {
    videoId: { type: String, required: true },
    title: { type: String },
    watchedAt: { type: Date, default: Date.now },
    progressSeconds: { type: Number, default: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['student', 'instructor', 'admin'], default: 'student' },
    allowedCategories: {
      type: [String],
      default: ['Motivational', 'Gov Job', 'Tech Stack'],
    },
    accessExpiresAt: { type: Date, default: null },
    watchHistory: { type: [watchHistorySchema], default: [] },
    reminderSettings: {
      enabled: { type: Boolean, default: false },
      dailyLimitMinutes: { type: Number, default: 30, min: 1, max: 1440 },
      message: {
        type: String,
        default: "Time's up! Take a break and review what you learned.",
        trim: true,
        maxlength: 200,
      },
      soundEnabled: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
