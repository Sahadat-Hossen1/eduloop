const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RevokedToken = require('../models/RevokedToken');
const DeviceSession = require('../models/DeviceSession');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token provided' });
    }

    const token = authHeader.split(' ')[1];
    const isRevoked = await RevokedToken.findOne({ token });
    if (isRevoked) {
      return res.status(401).json({ message: 'Token has been revoked' });
    }

    const session = await DeviceSession.findOne({ token });
    if (session && session.isRevoked) {
      return res.status(401).json({ message: 'Device session has been revoked' });
    }
    if (session) {
      DeviceSession.updateOne({ _id: session._id }, { lastActiveAt: new Date() }).catch(() => {});
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    if (user.accessExpiresAt && new Date(user.accessExpiresAt) < new Date()) {
      return res.status(403).json({ message: 'Account access has expired' });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, token invalid' });
  }
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: insufficient role permissions' });
    }
    next();
  };
};

module.exports = { protect, authorizeRoles };
