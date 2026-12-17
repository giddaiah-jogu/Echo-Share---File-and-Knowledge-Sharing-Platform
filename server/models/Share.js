const mongoose = require('mongoose');

const shareSchema = new mongoose.Schema({
  file: { type: mongoose.Schema.Types.ObjectId, ref: 'File', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sharedWith: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  permission: { type: String, enum: ['viewer', 'editor'], default: 'viewer' },
  shareToken: { type: String, required: true, unique: true, index: true },
  expiresAt: { type: Date, default: null },
  passwordHash: { type: String, default: null, select: false },
  isPublic: { type: Boolean, default: false },
  revoked: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Share', shareSchema);
