const crypto = require('crypto');
const GuestPass = require('../models/GuestPass');

const createPass = async (req, res, next) => {
  try {
    const { label, durationMinutes } = req.body;
    const minutes = Number(durationMinutes);

    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 43200) {
      return res.status(400).json({ message: 'durationMinutes must be between 1 and 43200 (30 days)' });
    }

    const token = crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + minutes * 60 * 1000);

    const pass = await GuestPass.create({
      token,
      label: typeof label === 'string' && label.trim() ? label.trim().slice(0, 100) : 'Friend Pass',
      expiresAt,
      createdBy: req.user._id,
    });

    res.status(201).json({ pass });
  } catch (error) {
    next(error);
  }
};

const listPasses = async (req, res, next) => {
  try {
    const passes = await GuestPass.find().sort({ createdAt: -1 }).limit(50);
    res.json({ passes });
  } catch (error) {
    next(error);
  }
};

const revokePass = async (req, res, next) => {
  try {
    const pass = await GuestPass.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!pass) {
      return res.status(404).json({ message: 'Pass not found' });
    }
    res.json({ message: 'Access pass revoked', pass });
  } catch (error) {
    next(error);
  }
};

const verifyPass = async (req, res, next) => {
  try {
    const token = req.query.token || req.headers['x-guest-pass'];
    if (!token) {
      return res.status(400).json({ valid: false, message: 'Pass token is required' });
    }

    const pass = await GuestPass.findOne({ token, isActive: true });
    if (!pass || new Date(pass.expiresAt) < new Date()) {
      return res.status(403).json({ valid: false, message: 'Access pass is invalid or expired' });
    }

    res.json({
      valid: true,
      label: pass.label,
      expiresAt: pass.expiresAt,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createPass, listPasses, revokePass, verifyPass };
