const mongoose = require('mongoose');
const { isHttpUrl } = require('../utils/url');
const { STATUSES } = require('../utils/lifecycle');

const organizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
  links: {
    type: [
      {
        label: {
          type: String,
          required: true,
          trim: true,
        },
        url: {
          type: String,
          required: true,
          trim: true,
          validate: {
            validator: isHttpUrl,
            message: 'Link URL must be a valid HTTP or HTTPS URL.',
          },
        },
      },
    ],
    default: [],
  },
  status: {
    type: String,
    enum: STATUSES,
    default: 'draft',
  },
},
{ timestamps: true });

module.exports = mongoose.model('Organization', organizationSchema);
