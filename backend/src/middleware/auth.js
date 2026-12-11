const User = require('../models/User');

async function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ error: 'Login required.' });
  }

  const user = await User.findById(req.session.userId).select('email role active organizationId');
  if (!user || !user.active) {
    await new Promise((resolve) => req.session.destroy(resolve));
    return res.status(401).json({ error: 'Login required.' });
  }

  req.user = {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    organizationId: user.organizationId ? user.organizationId.toString() : null,
  };
  return next();
}

module.exports = requireAuth;
