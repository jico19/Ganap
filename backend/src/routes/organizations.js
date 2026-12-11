const mongoose = require('mongoose');
const { Router } = require('express');
const Organization = require('../models/Organization');
const Event = require('../models/Event');
const Announcement = require('../models/Announcement');
const User = require('../models/User');
const requireAuth = require('../middleware/auth');
const requireOsas = require('../middleware/requireOsas');
const { canManageOrganization } = require('../middleware/ownership');
const { isHttpUrl } = require('../utils/url');
const {
  STATUSES,
  isValidStatus,
  canEditContent,
  statusAfterEdit,
  canTransition,
} = require('../utils/lifecycle');

const router = Router();

function organizationPayload(organization) {
  return {
    id: organization.id,
    name: organization.name,
    description: organization.description,
    links: organization.links.map((link) => ({ label: link.label, url: link.url })),
    status: organization.status,
  };
}

async function removeOrganizationContent(id) {
  const [events, announcements] = await Promise.all([
    Event.deleteMany({ organizationId: id }),
    Announcement.deleteMany({ organizationId: id }),
  ]);
  await User.updateMany({ organizationId: id }, { $set: { organizationId: null } });
  return { events: events.deletedCount, announcements: announcements.deletedCount };
}

function editDenialMessage(status) {
  if (status === 'pending') {
    return 'Pending content is read-only until approved or rejected.';
  }
  if (status === 'archived') {
    return 'Archived content cannot be edited.';
  }
  return 'You cannot edit this record.';
}

router.use(requireAuth);

router.get('/', requireOsas, async (_req, res) => {
  const organizations = await Organization.find().select('name status').sort({ name: 1 });
  return res.json({
    organizations: organizations.map((organization) => ({
      id: organization.id,
      name: organization.name,
      status: organization.status,
    })),
  });
});

router.post('/', requireOsas, async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) {
    return res.status(400).json({ errors: ['Organization name is required.'] });
  }

  const organization = await Organization.create({ name });
  return res.status(201).json({ organization: organizationPayload(organization) });
});

router.patch('/:id/profile', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid organization id.' });
  }

  const ownsRecord = canManageOrganization(req.user, id);
  if (!ownsRecord) {
    return res.status(403).json({ error: 'You can only manage your own organization.' });
  }

  const organization = await Organization.findById(id);
  if (!organization) {
    return res.status(404).json({ error: 'Organization not found.' });
  }
  if (!canEditContent({
    status: organization.status,
    role: req.user.role,
    ownsRecord,
  })) {
    return res.status(409).json({ error: editDenialMessage(organization.status) });
  }

  const body = req.body || {};
  const hasDescription = Object.prototype.hasOwnProperty.call(body, 'description');
  const hasLinks = Object.prototype.hasOwnProperty.call(body, 'links');
  if (!hasDescription && !hasLinks) {
    return res.status(400).json({ errors: ['Provide description or links.'] });
  }

  const errors = [];
  let description;
  let links;

  if (hasDescription) {
    if (typeof body.description !== 'string') {
      errors.push('Description must be text.');
    } else {
      description = body.description.trim();
    }
  }

  if (hasLinks) {
    if (!Array.isArray(body.links)) {
      errors.push('Links must be a list.');
    } else {
      links = [];
      body.links.forEach((link, index) => {
        const label = typeof link?.label === 'string' ? link.label.trim() : '';
        const url = typeof link?.url === 'string' ? link.url.trim() : '';
        if (!label) {
          errors.push(`Link ${index + 1} needs a label.`);
        }
        if (!isHttpUrl(url)) {
          errors.push(`Link ${index + 1} needs a valid HTTP or HTTPS URL.`);
        }
        if (label && isHttpUrl(url)) {
          links.push({ label, url });
        }
      });
    }
  }

  if (errors.length) {
    return res.status(400).json({ errors });
  }

  if (hasDescription) {
    organization.description = description;
  }
  if (hasLinks) {
    organization.links = links;
  }
  organization.status = statusAfterEdit(organization.status);
  await organization.save();

  return res.json({ organization: organizationPayload(organization) });
});

router.patch('/:id/status', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid organization id.' });
  }

  const ownsRecord = canManageOrganization(req.user, id);
  if (!ownsRecord) {
    return res.status(403).json({ error: 'You can only manage your own organization.' });
  }

  const organization = await Organization.findById(id);
  if (!organization) {
    return res.status(404).json({ error: 'Organization not found.' });
  }

  const status = req.body?.status;
  if (!isValidStatus(status)) {
    return res.status(400).json({
      errors: [`Status must be one of: ${STATUSES.join(', ')}.`],
    });
  }

  if (!canTransition({
    from: organization.status,
    to: status,
    role: req.user.role,
    ownsRecord,
  })) {
    return res.status(409).json({
      error: `Cannot change status from ${organization.status} to ${status}.`,
    });
  }

  organization.status = status;
  await organization.save();
  return res.json({ organization: organizationPayload(organization) });
});

router.patch('/:id', requireOsas, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid organization id.' });
  }

  const body = req.body || {};
  if (!Object.prototype.hasOwnProperty.call(body, 'name')) {
    return res.status(400).json({ errors: ['Provide name.'] });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) {
    return res.status(400).json({ errors: ['Organization name is required.'] });
  }

  const organization = await Organization.findById(id);
  if (!organization) {
    return res.status(404).json({ error: 'Organization not found.' });
  }

  organization.name = name;
  await organization.save();
  return res.json({ organization: organizationPayload(organization) });
});

router.delete('/:id', requireOsas, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid organization id.' });
  }

  const organization = await Organization.findById(id);
  if (!organization) {
    return res.status(404).json({ error: 'Organization not found.' });
  }

  const deleted = await removeOrganizationContent(id);
  await organization.deleteOne();
  return res.json({ status: 'ok', id, ...deleted });
});

module.exports = router;
module.exports.removeOrganizationContent = removeOrganizationContent;
