const { Router } = require('express');
const User = require('../models/User');
const requireAuth = require('../middleware/auth');

const router = Router();

function readCredentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const errors = [];

  if (!email) {
    errors.push('Email is required.');
  }
  if (!password) {
    errors.push('Password is required.');
  }

  return { email, password, errors };
}

router.post('/login', async (req, res) => {
  const { email, password, errors } = readCredentials(req.body);
  if (errors.length) {
    return res.status(400).json({ errors });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  const passwordMatches = user ? await user.verifyPassword(password) : false;
  if (!user || !user.active || !passwordMatches) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  req.session.userId = user._id.toString();
  req.session.email = user.email;
  req.session.role = user.role;

  return res.json({
    user: {
      email: user.email,
      role: user.role,
      organizationId: user.organizationId ? user.organizationId.toString() : null,
    },
  });
});

router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Unable to log out.' });
    }
    res.clearCookie('ganap.sid');
    return res.json({ status: 'ok' });
  });
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
