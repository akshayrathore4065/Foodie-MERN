const jwt = require('jsonwebtoken');
const { User } = require('../models');

const COOKIE_NAME = 'foodie_token';
const getJwtSecret = () => process.env.JWT_SECRET || 'dev_only_change_this_jwt_secret';

async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) return res.status(401).json({ message: 'Please sign in with Google to continue' });
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.userId).select('-__v');
    if (!user) return res.status(401).json({ message: 'Session expired. Please sign in again.' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired session. Please sign in again.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Please sign in to continue' });
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin, COOKIE_NAME, getJwtSecret };
