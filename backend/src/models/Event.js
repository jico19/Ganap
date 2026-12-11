const mongoose = require('mongoose');
const { isOptionalHttpUrl } = require('../utils/url');
const { STATUSES } = require('../utils/lifecycle');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    category: { type: String, required: true, trim: true },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    venue: { type: String, required: true, trim: true },
    link: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: isOptionalHttpUrl,
        message: 'Link must be a valid HTTP or HTTPS URL.',
      },
    },
    cancelled: { type: Boolean, default: false },
    status: { type: String, enum: STATUSES, default: 'draft' },
  },
  { timestamps: true },
);

eventSchema.pre('validate', function checkEnd() {
  if (this.start && this.end && this.end < this.start) {
    this.invalidate('end', 'End date/time must not be before start date/time.');
  }
});

module.exports = mongoose.model('Event', eventSchema);
