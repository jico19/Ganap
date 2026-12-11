const { Router } = require('express');
const Organization = require('../models/Organization');
const requireAuth = require('../middleware/auth');

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const isAdmin = req.user.role === 'osas';
  const organization = req.user.organizationId
    ? await Organization.findById(req.user.organizationId).select('name description links status')
    : null;

  return res.json({
    screen: isAdmin ? 'OSAS administration' : 'Officer management',
    role: req.user.role,
    email: req.user.email,
    organization: organization
      ? {
          id: organization.id,
          name: organization.name,
          description: organization.description,
          links: organization.links.map((link) => ({ label: link.label, url: link.url })),
          status: organization.status,
        }
      : null,
    message: isAdmin
      ? 'Manage officer accounts, organization assignments, and venue notices here.'
      : 'Manage your organization content here.',
  });
});

module.exports = router;
