const router = require('express').Router();
const { protect } = require('../middleware/auth');
const Notification = require('../models/Notification');

router.use(protect);
router.get('/', async (req, res) => res.json(await Notification.find({ recipient: req.user._id }).populate('sender', 'name').sort({ createdAt: -1 }).limit(100)));
router.put('/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findOne({ _id: req.params.id, recipient: req.user._id });
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    notification.isRead = true;
    await notification.save();
    res.json(notification);
  } catch (err) { next(err); }
});
router.delete('/:id', async (req, res) => {
  const result = await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.user._id });
  if (!result) return res.status(404).json({ message: 'Notification not found' });
  res.json({ message: 'Notification deleted' });
});

module.exports = router;
