const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const User = require('../models/User');
const File = require('../models/File');
const Share = require('../models/Share');
const fs = require('fs');

router.use(protect, adminOnly);
router.get('/dashboard', async (req, res) => {
  const [users, files, shares, storage] = await Promise.all([
    User.countDocuments(),
    File.countDocuments(),
    Share.countDocuments(),
    File.aggregate([{ $group: { _id: null, bytes: { $sum: '$fileSize' } } }])
  ]);
  res.json({ users, files, shares, storageBytes: storage[0]?.bytes || 0 });
});
router.get('/users', async (req, res) => {
  const search = req.query.search?.trim();
  const query = search ? { $or: [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }] } : {};
  res.json(await User.find(query).select('-password').sort({ createdAt: -1 }));
});
router.put('/users/:id/status', async (req, res, next) => {
  try {
    if (typeof req.body.isActive !== 'boolean') return res.status(400).json({ message: 'isActive must be true or false' });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user._id.toString() === req.user._id.toString()) return res.status(400).json({ message: 'You cannot change your own status' });
    user.isActive = req.body.isActive;
    await user.save();
    res.json(await User.findById(user._id).select('-password'));
  } catch (err) { next(err); }
});

router.delete('/files/:id', async (req, res, next) => {
  try {
    const File = require('../models/File');
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'File not found' });
    fs.unlink(file.filePath, () => {});
    await Share.deleteMany({ file: file._id });
    await file.deleteOne();
    res.json({ message: 'File removed by administrator' });
  } catch (err) { next(err); }
});

module.exports = router;
