const mongoose = require('mongoose');
const { isOptionalHttpUrl } = require('../utils/url');
const { STATUSES } = require('../utils/lifecycle');

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    category: { type: String, required: true, trim: true },
    link: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: isOptionalHttpUrl,
        message: 'Link must be a valid HTTP or HTTPS URL.',
      },
    },
    expiryDate: { type: Date, default: null },
    publishedAt: { type: Date, default: null },
    status: { type: String, enum: STATUSES, default: 'draft' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Announcement', announcementSchema);
