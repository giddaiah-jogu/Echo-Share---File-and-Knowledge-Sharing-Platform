const router = require('express').Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { protect } = require('../middleware/auth');
const File = require('../models/File');
const Share = require('../models/Share');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Activity = require('../models/Activity');

router.post('/', protect, async (req, res, next) => {
  try {
    const { fileId, email, isPublic, permission = 'viewer', expiresAt, password } = req.body;
    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ message: 'File not found' });
    if (file.owner.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Only the owner can share this file' });
    let sharedWith = null;
    if (!isPublic) {
      if (!email) return res.status(400).json({ message: 'Recipient email is required' });
      const recipient = await User.findOne({ email: email.toLowerCase() });
      if (!recipient) return res.status(404).json({ message: 'Registered user not found' });
      if (recipient._id.toString() === req.user._id.toString()) return res.status(400).json({ message: 'You cannot share a file with yourself' });
      sharedWith = recipient._id;
    }
    const share = await Share.create({
      file: file._id,
      owner: req.user._id,
      sharedWith,
      isPublic: Boolean(isPublic),
      permission: ['viewer', 'editor'].includes(permission) ? permission : 'viewer',
      shareToken: crypto.randomBytes(32).toString('hex'),
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      passwordHash: password ? await bcrypt.hash(password, 12) : null
    });
    if (sharedWith) {
      await Notification.create({ recipient: sharedWith, sender: req.user._id, message: `${req.user.name} shared "${file.originalName}" with you`, type: 'share' });
    }
    await Activity.create({ user: req.user._id, action: 'share', file: file._id, details: { isPublic: share.isPublic, permission: share.permission } });
    res.status(201).json(await share.populate(['file', 'owner', 'sharedWith']));
  } catch (err) { next(err); }
});

router.get('/sent', protect, async (req, res) => res.json(await Share.find({ owner: req.user._id }).populate('file sharedWith').sort({ createdAt: -1 })));
router.get('/received', protect, async (req, res) => res.json(await Share.find({ sharedWith: req.user._id, revoked: false }).populate('file owner').sort({ createdAt: -1 })));

router.get('/public/:token', async (req, res, next) => {
  try {
    const share = await Share.findOne({ shareToken: req.params.token, isPublic: true }).select('+passwordHash').populate('file owner');
    if (!share || share.revoked) return res.status(404).json({ message: 'This sharing link is invalid or revoked' });
    if (share.expiresAt && share.expiresAt <= new Date()) return res.status(410).json({ message: 'This sharing link has expired' });
    res.json({ name: share.file.originalName, size: share.file.fileSize, mimeType: share.file.mimeType, passwordProtected: Boolean(share.passwordHash), expiresAt: share.expiresAt });
  } catch (err) { next(err); }
});

router.delete('/:id', protect, async (req, res, next) => {
  try {
    const share = await Share.findById(req.params.id);
    if (!share) return res.status(404).json({ message: 'Sharing record not found' });
    if (share.owner.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Only the owner can revoke this share' });
    share.revoked = true;
    await share.save();
    res.json({ message: 'Share revoked successfully' });
  } catch (err) { next(err); }
});

router.get('/:id/download', protect, async (req, res, next) => {
  try {
    const share = await Share.findById(req.params.id).populate('file');
    if (!share || share.revoked) return res.status(404).json({ message: 'Sharing record not found or revoked' });
    if (share.expiresAt && share.expiresAt <= new Date()) return res.status(410).json({ message: 'This share has expired' });
    const allowed = share.owner.toString() === req.user._id.toString() || share.sharedWith?.toString() === req.user._id.toString();
    if (!allowed) return res.status(403).json({ message: 'You are not authorized to download this file' });
    res.download(share.file.filePath, share.file.originalName);
  } catch (err) { next(err); }
});

router.post('/public/:token/download', async (req, res, next) => {
  try {
    const share = await Share.findOne({ shareToken: req.params.token, isPublic: true }).select('+passwordHash').populate('file');
    if (!share || share.revoked) return res.status(404).json({ message: 'This sharing link is invalid or revoked' });
    if (share.expiresAt && share.expiresAt <= new Date()) return res.status(410).json({ message: 'This sharing link has expired' });
    if (share.passwordHash && !(await bcrypt.compare(req.body.password || '', share.passwordHash))) return res.status(401).json({ message: 'Invalid link password' });
    res.download(share.file.filePath, share.file.originalName);
  } catch (err) { next(err); }
});

module.exports = router;
