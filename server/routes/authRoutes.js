const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { signToken, setAuthCookie } = require('../utils/auth');
const { protect } = require('../middleware/auth');
const { rateLimit } = require('express-rate-limit');

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
router.use(authLimiter);

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword } = req.body;
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: 'Name, email and password are required' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
    if (password !== confirmPassword) return res.status(400).json({ message: 'Passwords do not match' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email is already registered' });
    const user = await User.create({ name, email: email.toLowerCase(), password });
    const token = signToken(user._id);
    setAuthCookie(res, token);
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, profileImage: user.profileImage } });
  } catch (err) { next(err); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !user.isActive || !(await user.comparePassword(password))) return res.status(401).json({ message: 'Invalid email or password' });
    const token = signToken(user._id);
    setAuthCookie(res, token);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, profileImage: user.profileImage } });
  } catch (err) { next(err); }
});

router.post('/logout', (req, res) => {
  res.clearCookie('echoshare_token');
  res.json({ message: 'Logged out successfully' });
});

router.get('/me', protect, (req, res) => {
  res.json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role, profileImage: req.user.profileImage });
});

module.exports = router;
