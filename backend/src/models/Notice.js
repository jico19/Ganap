const mongoose = require('mongoose');
const { STATUSES } = require('../utils/lifecycle');

const noticeSchema = new mongoose.Schema(
  {
    venueName: { type: String, required: true, trim: true },
    noticeType: { type: String, required: true, trim: true },
    affectedStart: { type: Date, required: true },
    affectedEnd: { type: Date, required: true },
    details: { type: String, required: true, trim: true },
    status: { type: String, enum: STATUSES, default: 'draft' },
  },
  { timestamps: true },
);

noticeSchema.pre('validate', function checkPeriod() {
  if (this.affectedStart && this.affectedEnd && this.affectedEnd < this.affectedStart) {
    this.invalidate('affectedEnd', 'Affected end must not be before affected start.');
  }
});

module.exports = mongoose.model('Notice', noticeSchema);
