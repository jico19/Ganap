const mongoose = require('mongoose');
const { Router } = require('express');
const User = require('../models/User');
const Organization = require('../models/Organization');
const requireAuth = require('../middleware/auth');
const requireOsas = require('../middleware/requireOsas');

const router = Router();

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    active: user.active,
    organizationId: user.organizationId ? user.organizationId.toString() : null,
  };
}

router.use(requireAuth, requireOsas);

router.get('/', async (_req, res) => {
  const officers = await User.find({ role: 'officer' })
    .select('email role active organizationId')
    .sort({ email: 1 });
  return res.json({ users: officers.map(publicUser) });
});

router.post('/', async (req, res) => {
  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const errors = [];

  if (!email || !email.includes('@')) {
    errors.push('Valid email is required.');
  }
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters.');
  }

  let organizationId = null;
  if (body.organizationId !== undefined && body.organizationId !== null && body.organizationId !== '') {
    if (!mongoose.Types.ObjectId.isValid(body.organizationId)) {
      errors.push('Organization must be an existing organization or null.');
    } else if (!(await Organization.exists({ _id: body.organizationId }))) {
      errors.push('Organization must be an existing organization or null.');
    } else {
      organizationId = body.organizationId;
    }
  }

  if (errors.length) {
    return res.status(400).json({ errors });
  }

  if (await User.exists({ email })) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    email,
    passwordHash,
    role: 'officer',
    active: true,
    organizationId,
  });

  return res.status(201).json({ user: publicUser(user) });
});

router.patch('/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid officer id.' });
  }

  const body = req.body || {};
  const hasOrganization = Object.prototype.hasOwnProperty.call(body, 'organizationId');
  const hasActive = Object.prototype.hasOwnProperty.call(body, 'active');
  if (!hasOrganization && !hasActive) {
    return res.status(400).json({ errors: ['Provide organizationId or active.'] });
  }

  const errors = [];
  let organizationId;

  if (hasOrganization) {
    if (body.organizationId === null || body.organizationId === '') {
      organizationId = null;
    } else if (!mongoose.Types.ObjectId.isValid(body.organizationId)) {
      errors.push('Organization must be an existing organization or null.');
    } else {
      const organization = await Organization.exists({ _id: body.organizationId });
      if (!organization) {
        errors.push('Organization must be an existing organization or null.');
      } else {
        organizationId = body.organizationId;
      }
    }
  }

  if (hasActive && typeof body.active !== 'boolean') {
    errors.push('Active must be true or false.');
  }

  if (errors.length) {
    return res.status(400).json({ errors });
  }

  const user = await User.findOne({ _id: id, role: 'officer' });
  if (!user) {
    return res.status(404).json({ error: 'Officer not found.' });
  }

  if (hasOrganization) {
    user.organizationId = organizationId;
  }
  if (hasActive) {
    user.active = body.active;
  }
  await user.save();

  return res.json({ user: publicUser(user) });
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid officer id.' });
  }

  const user = await User.findOne({ _id: id, role: 'officer' });
  if (!user) {
    return res.status(404).json({ error: 'Officer not found.' });
  }

  await user.deleteOne();
  return res.json({ status: 'ok', id });
});

module.exports = router;
