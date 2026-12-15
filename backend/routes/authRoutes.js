import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'dev_fallback_secret_change_me', {
    expiresIn: '30d',
  });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const {
      fullName,
      username,
      phoneNumber,
      password,
      ageGroup,
      city,
      schoolOrMadrasa,
      preferredLanguage,
      avatar,
    } = req.body;

    if (!fullName || !username || !phoneNumber || !password || !ageGroup || !city) {
      return res.status(400).json({ message: 'Please fill in all required fields.' });
    }

    if (!['10-12', '13-15', '16-18'].includes(ageGroup)) {
      return res.status(400).json({ message: 'Invalid age group. Must be 10-12, 13-15, or 16-18.' });
    }

    if (!['boy', 'girl'].includes(avatar)) {
      return res
        .status(400)
        .json({ message: 'Invalid avatar selection. Only boy or girl avatars are allowed.' });
    }

    const existing = await User.findOne({ username: username.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'Username is already taken.' });
    }

    const user = await User.create({
      fullName: fullName.trim(),
      username: username.toLowerCase().trim(),
      phoneNumber: phoneNumber.trim(),
      password,
      ageGroup,
      city: city.trim(),
      schoolOrMadrasa: (schoolOrMadrasa || '').trim(),
      preferredLanguage: preferredLanguage === 'ur' ? 'ur' : 'en',
      avatar,
      role: 'user',
    });

    res.status(201).json({
      token: generateToken(user._id),
      user: user.toSafeObject(),
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { identifier, username, password } = req.body;
    const loginKey = (identifier || username || '').trim();

    if (!loginKey || !password) {
      return res.status(400).json({ message: 'Username/phone and password are required.' });
    }

    const user = await User.findOne({
      $or: [{ username: loginKey.toLowerCase() }, { phoneNumber: loginKey }],
    });

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    res.json({
      token: generateToken(user._id),
      user: user.toSafeObject(),
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Login failed' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: req.user.toSafeObject() });
});

// PATCH /api/auth/profile
router.patch('/profile', protect, async (req, res) => {
  try {
    const { fullName, city, schoolOrMadrasa, preferredLanguage, avatar, ageGroup } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (fullName) user.fullName = fullName.trim();
    if (city) user.city = city.trim();
    if (typeof schoolOrMadrasa === 'string') user.schoolOrMadrasa = schoolOrMadrasa.trim();
    if (preferredLanguage && ['en', 'ur'].includes(preferredLanguage)) {
      user.preferredLanguage = preferredLanguage;
    }
    if (avatar) {
      if (!['boy', 'girl'].includes(avatar)) {
        return res.status(400).json({ message: 'Only boy or girl avatars are permitted.' });
      }
      user.avatar = avatar;
    }
    if (ageGroup && ['10-12', '13-15', '16-18'].includes(ageGroup)) {
      user.ageGroup = ageGroup;
    }

    await user.save();
    res.json({ user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Profile update failed' });
  }
});

export default router;
