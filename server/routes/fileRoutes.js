const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const File = require('../models/File');
const Share = require('../models/Share');
const Notification = require('../models/Notification');
const Activity = require('../models/Activity');

router.use(protect);

router.post('/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'A file is required' });
    const file = await File.create({
      originalName: req.file.originalname,
      storedName: req.file.filename,
      filePath: req.file.path,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      owner: req.user._id
    });
    await Notification.create({ recipient: req.user._id, sender: req.user._id, message: `${file.originalName} was uploaded successfully`, type: 'upload' });
    await Activity.create({ user: req.user._id, action: 'upload', file: file._id, details: { name: file.originalName } });
    res.status(201).json(file);
  } catch (err) { next(err); }
});

router.get('/', async (req, res, next) => {
  try {
    const { search = '', type = '', sort = 'newest' } = req.query;
    const query = { owner: req.user._id };
    if (search) query.originalName = { $regex: search, $options: 'i' };
    if (type) {
      const map = { pdf: 'application/pdf', images: 'image/', documents: 'document|text/plain|msword', videos: 'video/', spreadsheets: 'spreadsheet|excel', other: '__none__' };
      const pattern = map[type];
      if (pattern && pattern !== '__none__') query.mimeType = { $regex: pattern, $options: 'i' };
    }
    let cursor = File.find(query);
    cursor = sort === 'oldest' ? cursor.sort({ createdAt: 1 }) : sort === 'name' ? cursor.sort({ originalName: 1 }) : sort === 'size' ? cursor.sort({ fileSize: -1 }) : cursor.sort({ createdAt: -1 });
    const files = await cursor;
    res.json(files);
  } catch (err) { next(err); }
});

async function findOwnedFile(req, res, next) {
  const file = await File.findById(req.params.id);
  if (!file) return res.status(404).json({ message: 'File not found' });
  if (file.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') return res.status(403).json({ message: 'You do not have permission to access this file' });
  req.fileRecord = file;
  next();
}

router.get('/:id', findOwnedFile, (req, res) => res.json(req.fileRecord));

router.get('/:id/download', async (req, res, next) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'File not found' });
    const owned = file.owner.toString() === req.user._id.toString();
    const share = !owned ? await Share.findOne({ file: file._id, sharedWith: req.user._id, revoked: false, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] }) : null;
    if (!owned && !share) return res.status(403).json({ message: 'You do not have permission to download this file' });
    res.download(file.filePath, file.originalName);
  } catch (err) { next(err); }
});

router.put('/:id', findOwnedFile, async (req, res, next) => {
  try {
    if (!req.body.originalName?.trim()) return res.status(400).json({ message: 'File name is required' });
    req.fileRecord.originalName = req.body.originalName.trim();
    await req.fileRecord.save();
    await Activity.create({ user: req.user._id, action: 'rename', file: req.fileRecord._id, details: { name: req.fileRecord.originalName } });
    res.json(req.fileRecord);
  } catch (err) { next(err); }
});

router.delete('/:id', findOwnedFile, async (req, res, next) => {
  try {
    fs.unlink(req.fileRecord.filePath, () => {});
    await Share.deleteMany({ file: req.fileRecord._id });
    await req.fileRecord.deleteOne();
    await Activity.create({ user: req.user._id, action: 'delete', details: { name: req.fileRecord.originalName } });
    res.json({ message: 'File deleted successfully' });
  } catch (err) { next(err); }
});

module.exports = router;
