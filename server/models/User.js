const { Schema, model } = require('mongoose');

const userSchema = new Schema({
  googleId: { type: String, unique: true, sparse: true, index: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  password: { type: String, select: false },
  authProvider: { type: [String], default: ['local'] },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  picture: { type: String, default: '' },
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false },
  lastLoginAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = model('User', userSchema);
