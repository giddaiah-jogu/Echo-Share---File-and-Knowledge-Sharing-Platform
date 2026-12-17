const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const uploadImage = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '..', 'uploads'),
    filename: (req, file, cb) => cb(null, `profile-${Date.now()}-${file.originalname}`)
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ['image/jpeg', 'image/png'].includes(file.mimetype))
});

router.use(protect);
router.get('/profile', (req, res) => res.json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role, profileImage: req.user.profileImage, createdAt: req.user.createdAt }));

router.put('/profile', uploadImage.single('profileImage'), async (req, res, next) => {
  try {
    if (req.body.name) req.user.name = req.body.name.trim();
    if (req.body.email) {
      const email = req.body.email.toLowerCase();
      if (await User.findOne({ email, _id: { $ne: req.user._id } })) return res.status(409).json({ message: 'Email is already in use' });
      req.user.email = email;
    }
    if (req.file) req.user.profileImage = `/uploads/${req.file.filename}`;
    await req.user.save();
    res.json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role, profileImage: req.user.profileImage });
  } catch (err) { next(err); }
});

router.put('/change-password', async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!currentPassword || !(await user.comparePassword(currentPassword))) return res.status(400).json({ message: 'Current password is incorrect' });
    if (!newPassword || newPassword.length < 8) return res.status(400).json({ message: 'New password must be at least 8 characters' });
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password changed successfully' });
  } catch (err) { next(err); }
});

module.exports = router;
