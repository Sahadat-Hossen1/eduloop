const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RevokedToken = require('../models/RevokedToken');

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'dev_secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const register = async (req, res, next) => {
  try {
    const { name, email, password, role, allowedCategories } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'student',
      allowedCategories: allowedCategories || ['Motivational', 'Gov Job', 'Tech Stack'],
    });

    const token = signToken(user._id);
    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        allowedCategories: user.allowedCategories,
      },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.accessExpiresAt && new Date(user.accessExpiresAt) < new Date()) {
      return res.status(403).json({ message: 'Account access has expired' });
    }

    const token = signToken(user._id);
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        allowedCategories: user.allowedCategories,
      },
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const decoded = jwt.decode(req.token);
    const expiresAt = decoded?.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 7 * 86400000);
    await RevokedToken.create({ token: req.token, expiresAt });
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res) => {
  res.json({ user: req.user });
};

const updateReminderSettings = async (req, res, next) => {
  try {
    const { enabled, dailyLimitMinutes, message, soundEnabled } = req.body;
    const updates = {};

    if (typeof enabled === 'boolean') {
      updates['reminderSettings.enabled'] = enabled;
    }
    if (dailyLimitMinutes !== undefined) {
      const minutes = Number(dailyLimitMinutes);
      if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) {
        return res.status(400).json({ message: 'dailyLimitMinutes must be between 1 and 1440' });
      }
      updates['reminderSettings.dailyLimitMinutes'] = Math.round(minutes);
    }
    if (typeof message === 'string') {
      updates['reminderSettings.message'] = message.trim().slice(0, 200);
    }
    if (typeof soundEnabled === 'boolean') {
      updates['reminderSettings.soundEnabled'] = soundEnabled;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.json({ reminderSettings: user.reminderSettings });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, logout, getMe, updateReminderSettings };
