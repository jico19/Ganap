const test = require('node:test');
const assert = require('node:assert/strict');
const { isEligible } = require('./eligibility');

const now = new Date('2026-11-27T12:00:00.000Z');

test('only published records are eligible', () => {
  assert.equal(isEligible('events', { status: 'published', end: '2026-12-01T00:00:00.000Z' }, now), true);
  for (const status of ['draft', 'pending', 'rejected', 'archived']) {
    assert.equal(isEligible('events', { status, end: '2026-12-01T00:00:00.000Z' }, now), false);
  }
});

test('past events and expired announcements are not current', () => {
  assert.equal(isEligible('events', { status: 'published', end: '2026-11-26T00:00:00.000Z' }, now), false);
  assert.equal(isEligible('announcements', { status: 'published', expiryDate: '2026-11-26T00:00:00.000Z' }, now), false);
  assert.equal(isEligible('announcements', { status: 'published', expiryDate: null }, now), true);
});

test('notices are eligible only inside their configured period', () => {
  const notice = {
    status: 'published',
    affectedStart: '2026-11-27T00:00:00.000Z',
    affectedEnd: '2026-11-30T00:00:00.000Z',
  };
  assert.equal(isEligible('notices', notice, now), true);
  assert.equal(isEligible('notices', { ...notice, affectedStart: '2026-11-28T00:00:00.000Z' }, now), false);
  assert.equal(isEligible('notices', { ...notice, affectedEnd: '2026-11-26T00:00:00.000Z' }, now), false);
});
