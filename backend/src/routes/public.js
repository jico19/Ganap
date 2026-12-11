const mongoose = require('mongoose');
const { Router } = require('express');
const Organization = require('../models/Organization');
const Event = require('../models/Event');
const Announcement = require('../models/Announcement');
const Notice = require('../models/Notice');
const { PUBLIC_STATUS } = require('../utils/lifecycle');
const { isEligible } = require('../utils/eligibility');

const router = Router();

const CONTENT = {
  events: { model: Event, sort: { start: 1 } },
  announcements: { model: Announcement, sort: { publishedAt: -1, updatedAt: -1 } },
  notices: { model: Notice, sort: { affectedStart: 1 } },
};

function organizationPayload(organization) {
  return {
    id: organization.id,
    name: organization.name,
    description: organization.description,
    links: organization.links.map((link) => ({ label: link.label, url: link.url })),
    updatedAt: organization.updatedAt ? organization.updatedAt.toISOString() : null,
  };
}

function contentPayload(type, record) {
  const result = {
    id: record.id,
    source: type === 'notices' ? 'OSAS' : record.organizationId?.name || 'Unknown organization',
    updatedAt: record.updatedAt ? record.updatedAt.toISOString() : null,
  };

  if (type !== 'notices') {
    result.organizationId = record.organizationId?._id?.toString() || null;
  }

  if (type === 'events') {
    Object.assign(result, {
      title: record.title,
      description: record.description,
      category: record.category,
      start: record.start.toISOString(),
      end: record.end.toISOString(),
      venue: record.venue,
      link: record.link || '',
      cancelled: record.cancelled,
    });
  } else if (type === 'announcements') {
    Object.assign(result, {
      title: record.title,
      body: record.body,
      category: record.category,
      link: record.link || '',
      expiryDate: record.expiryDate ? record.expiryDate.toISOString() : null,
      publishedAt: record.publishedAt ? record.publishedAt.toISOString() : null,
    });
  } else {
    Object.assign(result, {
      venueName: record.venueName,
      noticeType: record.noticeType,
      affectedStart: record.affectedStart.toISOString(),
      affectedEnd: record.affectedEnd.toISOString(),
      details: record.details,
    });
  }

  return result;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsedDate(value, endOfDay = false) {
  if (!value) {
    return null;
  }
  const time = Date.parse(value);
  if (Number.isNaN(time)) {
    return null;
  }
  const date = new Date(time);
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
}

function buildQuery(type, query) {
  const clauses = [{ status: PUBLIC_STATUS }];
  const searchableFields = {
    events: ['title', 'description', 'category', 'venue'],
    announcements: ['title', 'body', 'category'],
    notices: ['venueName', 'noticeType', 'details'],
  };

  if (typeof query.q === 'string' && query.q.trim()) {
    const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
    clauses.push({
      $or: searchableFields[type].map((field) => ({ [field]: { $regex: pattern } })),
    });
  }

  if (type === 'notices') {
    if (query.organizationId || query.category || query.startFrom || query.startTo) {
      clauses.push({ _id: null });
    }
  } else {
    if (
      typeof query.organizationId === 'string' &&
      mongoose.Types.ObjectId.isValid(query.organizationId)
    ) {
      clauses.push({ organizationId: query.organizationId });
    }
    if (typeof query.category === 'string' && query.category.trim()) {
      clauses.push({ category: query.category.trim() });
    }
  }

  if (type === 'events') {
    const from = parsedDate(query.startFrom);
    const to = parsedDate(query.startTo, true);
    if (from) {
      clauses.push({ start: { $gte: from } });
    }
    if (to) {
      clauses.push({ start: { $lte: to } });
    }
  }

  return { $and: clauses };
}

async function findEligible(type, query) {
  let cursor = CONTENT[type].model
    .find(buildQuery(type, query))
    .sort(CONTENT[type].sort);
  if (type !== 'notices') {
    cursor = cursor.populate('organizationId', 'name');
  }
  const records = await cursor;
  return records.filter((record) => isEligible(type, record));
}

router.get('/organizations', async (_req, res) => {
  const organizations = await Organization.find({ status: PUBLIC_STATUS })
    .select('name description links updatedAt')
    .sort({ name: 1 });
  return res.json({ organizations: organizations.map(organizationPayload) });
});

router.get('/organizations/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'Organization not found.' });
  }

  const organization = await Organization.findOne({ _id: id, status: PUBLIC_STATUS })
    .select('name description links updatedAt');
  if (!organization) {
    return res.status(404).json({ error: 'Organization not found.' });
  }

  return res.json({ organization: organizationPayload(organization) });
});

router.get('/dashboard', async (req, res) => {
  const [organizations, events, announcements, notices] = await Promise.all([
    Organization.find({ status: PUBLIC_STATUS }).select('name description links updatedAt').sort({ name: 1 }),
    findEligible('events', req.query),
    findEligible('announcements', req.query),
    findEligible('notices', req.query),
  ]);

  return res.json({
    organizations: organizations.map(organizationPayload),
    events: events.map((event) => contentPayload('events', event)),
    announcements: announcements.map((announcement) => contentPayload('announcements', announcement)),
    notices: notices.map((notice) => contentPayload('notices', notice)),
  });
});

for (const type of Object.keys(CONTENT)) {
  router.get(`/${type}/:id`, async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Record not found.' });
    }

    let query = CONTENT[type].model.findOne({ _id: id, ...buildQuery(type, {}) });
    if (type !== 'notices') {
      query = query.populate('organizationId', 'name');
    }
    const record = await query;
    if (!record || !isEligible(type, record)) {
      return res.status(404).json({ error: 'Record not found.' });
    }

    return res.json({ [type.replace(/s$/, '')]: contentPayload(type, record) });
  });
}

module.exports = router;
module.exports.buildQuery = buildQuery;
