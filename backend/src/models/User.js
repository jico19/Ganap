const mongoose = require('mongoose');
const { randomBytes, scrypt: scryptCallback, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const scrypt = promisify(scryptCallback);
const keyLength = 64;

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    required: true,
    enum: ['officer', 'osas'],
  },
  active: {
    type: Boolean,
    default: true,
  },
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    default: null,
  },
});

userSchema.statics.hashPassword = async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, keyLength);
  return `${salt}:${derived.toString('hex')}`;
};

userSchema.methods.verifyPassword = async function verifyPassword(password) {
  const [salt, storedHash] = this.passwordHash.split(':');
  if (!salt || !storedHash) {
    return false;
  }

  const stored = Buffer.from(storedHash, 'hex');
  if (stored.length !== keyLength) {
    return false;
  }

  const derived = await scrypt(password, salt, keyLength);
  return timingSafeEqual(stored, derived);
};

module.exports = mongoose.model('User', userSchema);
