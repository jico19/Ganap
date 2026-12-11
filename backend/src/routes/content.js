const mongoose = require('mongoose');
const { Router } = require('express');
const Event = require('../models/Event');
const Announcement = require('../models/Announcement');
const Notice = require('../models/Notice');
const Organization = require('../models/Organization');
const requireAuth = require('../middleware/auth');
const { canManageOrganization } = require('../middleware/ownership');
const {
  STATUSES,
  isValidStatus,
  canEditContent,
  canDeleteContent,
  statusAfterEdit,
  canTransition,
} = require('../utils/lifecycle');
const { validateContent } = require('../utils/contentValidation');

const router = Router();

const TYPES = {
  events: {
    model: Event,
    owned: true,
    sort: { start: 1 },
    fields: ['title', 'description', 'organizationId', 'category', 'start', 'end', 'venue', 'link'],
  },
  announcements: {
    model: Announcement,
    owned: true,
    sort: { publishedAt: -1, updatedAt: -1 },
    fields: ['title', 'body', 'organizationId', 'category', 'link', 'expiryDate'],
  },
  notices: {
    model: Notice,
    owned: false,
    osasOnly: true,
    sort: { affectedStart: 1 },
    fields: ['venueName', 'noticeType', 'affectedStart', 'affectedEnd', 'details'],
  },
};

function serialize(type, record) {
  const result = {
    id: record.id,
    status: record.status,
    updatedAt: record.updatedAt ? record.updatedAt.toISOString() : null,
  };

  for (const field of TYPES[type].fields) {
    const value = record[field];
    if (field === 'organizationId') {
      result[field] = value ? value.toString() : null;
    } else if (value instanceof Date) {
      result[field] = value.toISOString();
    } else {
      result[field] = value ?? '';
    }
  }

  if (type === 'events') {
    result.cancelled = record.cancelled;
  }
  if (type === 'announcements') {
    result.publishedAt = record.publishedAt ? record.publishedAt.toISOString() : null;
  }
  if (type === 'notices') {
    result.source = 'OSAS';
  }

  return result;
}

function inScope(req, type, record) {
  if (TYPES[type].osasOnly) {
    return req.user.role === 'osas';
  }
  return canManageOrganization(req.user, record.organizationId);
}

function listScope(req, type) {
  if (TYPES[type].osasOnly) {
    return req.user.role === 'osas' ? {} : { _id: null };
  }
  if (req.user.role === 'osas') {
    return {};
  }
  return { organizationId: req.user.organizationId || null };
}

async function organizationExists(id) {
  return Boolean(id) && Boolean(await Organization.exists({ _id: id }));
}

router.use(requireAuth);

for (const [type, config] of Object.entries(TYPES)) {
  router.get(`/${type}`, async (req, res) => {
    const records = await config.model.find(listScope(req, type)).sort(config.sort);
    return res.json({ [type]: records.map((record) => serialize(type, record)) });
  });

  router.post(`/${type}`, async (req, res) => {
    const { errors, value } = validateContent(type, req.body);
    if (config.osasOnly && req.user.role !== 'osas') {
      errors.push('Only OSAS can manage venue notices.');
    }
    if (!config.osasOnly && !(await organizationExists(value.organizationId))) {
      errors.push('Organization must be an existing organization.');
    }
    if (errors.length) {
      return res.status(400).json({ errors });
    }
    if (!config.osasOnly && !canManageOrganization(req.user, value.organizationId)) {
      return res.status(403).json({ error: 'You can only manage your own organization content.' });
    }

    const record = await config.model.create(value);
    return res.status(201).json({ [type.replace(/s$/, '')]: serialize(type, record) });
  });

  router.patch(`/${type}/:id/status`, async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: `Invalid ${type.replace(/s$/, '')} id.` });
    }

    const record = await config.model.findById(id);
    if (!record) {
      return res.status(404).json({ error: `${type.replace(/s$/, '')} not found.` });
    }
    if (!inScope(req, type, record)) {
      return res.status(403).json({ error: 'You can only manage your own organization content.' });
    }

    const status = req.body?.status;
    if (!isValidStatus(status)) {
      return res.status(400).json({
        errors: [`Status must be one of: ${STATUSES.join(', ')}.`],
      });
    }
    if (!canTransition({
      from: record.status,
      to: status,
      role: req.user.role,
      ownsRecord: true,
      directPublish: Boolean(config.osasOnly),
    })) {
      return res.status(409).json({
        error: `Cannot change status from ${record.status} to ${status}.`,
      });
    }

    record.status = status;
    if (type === 'announcements' && status === 'published' && !record.publishedAt) {
      record.publishedAt = new Date();
    }
    await record.save();
    return res.json({ [type.replace(/s$/, '')]: serialize(type, record) });
  });

  router.patch(`/${type}/:id`, async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: `Invalid ${type.replace(/s$/, '')} id.` });
    }

    const record = await config.model.findById(id);
    if (!record) {
      return res.status(404).json({ error: `${type.replace(/s$/, '')} not found.` });
    }
    if (!inScope(req, type, record)) {
      return res.status(403).json({ error: 'You can only manage your own organization content.' });
    }
    if (!canEditContent({
      status: record.status,
      role: req.user.role,
      ownsRecord: true,
    })) {
      return res.status(409).json({ error: 'This record cannot be edited in its current state.' });
    }

    const { errors, value } = validateContent(type, req.body);
    if (config.osasOnly && req.user.role !== 'osas') {
      errors.push('Only OSAS can manage venue notices.');
    }
    if (!config.osasOnly && !(await organizationExists(value.organizationId))) {
      errors.push('Organization must be an existing organization.');
    }
    if (errors.length) {
      return res.status(400).json({ errors });
    }
    if (!config.osasOnly && !canManageOrganization(req.user, value.organizationId)) {
      return res.status(403).json({ error: 'You can only manage your own organization content.' });
    }

    Object.assign(record, value);
    if (type !== 'notices') {
      record.status = statusAfterEdit(record.status);
    }
    await record.save();
    return res.json({ [type.replace(/s$/, '')]: serialize(type, record) });
  });

  router.delete(`/${type}/:id`, async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: `Invalid ${type.replace(/s$/, '')} id.` });
    }

    const record = await config.model.findById(id);
    if (!record) {
      return res.status(404).json({ error: `${type.replace(/s$/, '')} not found.` });
    }
    if (!inScope(req, type, record)) {
      return res.status(403).json({ error: 'You can only manage your own organization content.' });
    }
    if (!canDeleteContent({
      status: record.status,
      role: req.user.role,
      ownsRecord: true,
    })) {
      return res.status(409).json({ error: 'Pending content cannot be deleted until reviewed.' });
    }

    await record.deleteOne();
    return res.json({ status: 'ok', id });
  });
}

router.patch('/events/:id/cancelled', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid event id.' });
  }

  const event = await Event.findById(id);
  if (!event) {
    return res.status(404).json({ error: 'Event not found.' });
  }
  if (!canManageOrganization(req.user, event.organizationId)) {
    return res.status(403).json({ error: 'You can only manage your own organization content.' });
  }
  if (!canEditContent({
    status: event.status,
    role: req.user.role,
    ownsRecord: true,
  })) {
    return res.status(409).json({ error: 'This event cannot be changed in its current state.' });
  }
  if (typeof req.body?.cancelled !== 'boolean') {
    return res.status(400).json({ errors: ['Cancelled must be true or false.'] });
  }

  event.cancelled = req.body.cancelled;
  await event.save();
  return res.json({ event: serialize('events', event) });
});

module.exports = router;
