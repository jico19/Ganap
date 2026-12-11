const test = require('node:test');
const assert = require('node:assert/strict');
const Event = require('../models/Event');
const Announcement = require('../models/Announcement');
const User = require('../models/User');
const { removeOrganizationContent } = require('./organizations');

const organizationId = '507f1f77bcf86cd799439011';

function stub(Model, method, implementation) {
  const descriptor = Object.getOwnPropertyDescriptor(Model, method);
  Model[method] = implementation;
  return () => {
    if (descriptor) {
      Object.defineProperty(Model, method, descriptor);
    } else {
      delete Model[method];
    }
  };
}

test('organization deletion cascades to its events and announcements', async () => {
  const calls = [];
  const restore = [
    stub(Event, 'deleteMany', async (filter) => {
      calls.push({ model: 'events', filter });
      return { deletedCount: 2 };
    }),
    stub(Announcement, 'deleteMany', async (filter) => {
      calls.push({ model: 'announcements', filter });
      return { deletedCount: 3 };
    }),
    stub(User, 'updateMany', async (filter, update) => {
      calls.push({ model: 'users', filter, update });
      return { modifiedCount: 1 };
    }),
  ];

  try {
    const result = await removeOrganizationContent(organizationId);

    assert.deepEqual(calls, [
      { model: 'events', filter: { organizationId } },
      { model: 'announcements', filter: { organizationId } },
      { model: 'users', filter: { organizationId }, update: { $set: { organizationId: null } } },
    ]);
    assert.deepEqual(result, { events: 2, announcements: 3 });
  } finally {
    restore.forEach((undo) => undo());
  }
});
