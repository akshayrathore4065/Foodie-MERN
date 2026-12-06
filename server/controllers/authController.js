const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { verifyGoogleCredential } = require('../services/googleAuthService');
const { sendAuthEmail, sendWelcomeEmail, sendPasswordResetEmail } = require('../services/emailService');
const { COOKIE_NAME, getJwtSecret } = require('../middleware/authMiddleware');

const EMAIL_RX = /^\S+@\S+\.\S+$/;
const CLIENT_URL = () => (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();

function cookieOptions(rememberMe) {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = process.env.COOKIE_SAME_SITE || (isProd ? 'none' : 'lax');
  const base = {
    httpOnly: true,
    sameSite,
    secure: isProd || sameSite === 'none',
  };
  if (rememberMe === false) return base; // session cookie
  return { ...base, maxAge: (rememberMe ? 30 : 7) * 24 * 60 * 60 * 1000 };
}

function setAuthCookie(res, user, rememberMe = true) {
  const expiresIn = rememberMe === false ? '1d' : rememberMe ? '30d' : '7d';
  const token = jwt.sign(
    { userId: user._id.toString(), email: user.email },
    getJwtSecret(),
    { expiresIn }
  );
  res.cookie(COOKIE_NAME, token, cookieOptions(rememberMe));
}

function safeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    picture: user.picture || '',
    authProvider: user.authProvider || [],
    role: user.role || 'user',
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

async function register(req, res) {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!name || name.length < 2) {
      return res.status(400).json({ message: 'Please enter your full name (at least 2 characters).' });
    }
    if (!EMAIL_RX.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists. Please sign in.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      authProvider: ['local'],
      lastLoginAt: new Date(),
    });

    setAuthCookie(res, user, true);
    // Send welcome email in the background — never block the HTTP response on SMTP.
    sendWelcomeEmail({ to: user.email, name: user.name })
      .catch((e) => console.error('Welcome email error:', e.message));

    res.status(201).json({
      user: safeUser(user),
      isNewUser: true,
      emailStatus: { sent: false },
    });
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ message: 'Unable to create account right now. Please try again.' });
  }
}

async function login(req, res) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const rememberMe = req.body.rememberMe !== false;

    if (!EMAIL_RX.test(email) || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (!user.password) {
      return res.status(401).json({
        message: 'This account uses Google Sign-In. Continue with Google or reset your password to set one.',
      });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    setAuthCookie(res, user, rememberMe);
    sendAuthEmail({ to: user.email, name: user.name, isNewUser: false })
      .catch((e) => console.error('Login email error:', e.message));

    res.json({
      user: safeUser(user),
      isNewUser: false,
      emailStatus: { sent: false },
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Unable to sign in right now. Please try again.' });
  }
}

async function googleLogin(req, res) {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ message: 'Google credential token is required' });

    const profile = await verifyGoogleCredential(credential);
    let user = await User.findOne({ $or: [{ googleId: profile.googleId }, { email: profile.email }] });
    let isNewUser = false;

    if (!user) {
      user = await User.create({
        ...profile,
        authProvider: ['google'],
        lastLoginAt: new Date(),
      });
      isNewUser = true;
    } else {
      user.googleId = profile.googleId;
      user.name = profile.name || user.name;
      user.picture = profile.picture || user.picture;
      if (!user.authProvider?.includes('google')) {
        user.authProvider = [...(user.authProvider || []), 'google'];
      }
      user.lastLoginAt = new Date();
      await user.save();
    }

    setAuthCookie(res, user, true);
    sendAuthEmail({ to: user.email, name: user.name, isNewUser })
      .catch((e) => console.error('Google auth email error:', e.message));

    res.json({
      user: safeUser(user),
      isNewUser,
      emailStatus: { sent: false },
    });
  } catch (err) {
    console.error('Google auth error:', err.message);
    res.status(err.statusCode || 401).json({
      message: err.statusCode === 500 ? err.message : 'Google authentication failed. Please try again.',
    });
  }
}

async function forgotPassword(req, res) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!EMAIL_RX.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const user = await User.findOne({ email });
    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
      user.resetPasswordToken = hashedToken;
      user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();

      const resetUrl = `${CLIENT_URL()}/reset-password/${rawToken}`;
      sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl })
        .catch((e) => console.error('Password reset email error:', e.message));
    }

    // Never reveal whether the email address is registered
    res.json({
      message: 'If an account exists for that email, a password reset link has been sent.',
    });
  } catch (err) {
    console.error('Forgot password error:', err.message);
    res.status(500).json({ message: 'Unable to process password reset request right now.' });
  }
}

async function resetPassword(req, res) {
  try {
    const rawToken = String(req.params.token || req.body.token || '').trim();
    const password = String(req.body.password || '');

    if (!rawToken) {
      return res.status(400).json({ message: 'Reset token is missing.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
    }

    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+password +resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ message: 'This password reset link is invalid or has expired.' });
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    if (!user.authProvider?.includes('local')) {
      user.authProvider = [...(user.authProvider || []), 'local'];
    }
    await user.save();

    res.json({ message: 'Your password has been reset successfully. You can now sign in.' });
  } catch (err) {
    console.error('Reset password error:', err.message);
    res.status(500).json({ message: 'Unable to reset password right now. Please try again.' });
  }
}

function getMe(req, res) {
  res.json({ user: safeUser(req.user) });
}

function logout(req, res) {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = process.env.COOKIE_SAME_SITE || (isProd ? 'none' : 'lax');
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite,
    secure: isProd || sameSite === 'none',
  });
  res.json({ ok: true, message: 'Logged out successfully' });
}

module.exports = {
  register,
  login,
  googleLogin,
  forgotPassword,
  resetPassword,
  getMe,
  logout,
};
