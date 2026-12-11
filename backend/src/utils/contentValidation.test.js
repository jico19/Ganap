const test = require('node:test');
const assert = require('node:assert/strict');
const { validateContent } = require('./contentValidation');

const organizationId = '507f1f77bcf86cd799439011';

test('event requires listed fields and rejects an end before start', () => {
  const valid = validateContent('events', {
    title: 'Open house',
    description: 'Visit the club',
    organizationId,
    category: 'Academic',
    start: '2026-12-01T10:00',
    end: '2026-12-01T12:00',
    venue: 'Hall 1',
  });
  assert.deepEqual(valid.errors, []);

  const invalid = validateContent('events', {
    title: 'Open house',
    description: 'Visit the club',
    organizationId,
    category: 'Academic',
    start: '2026-12-01T12:00',
    end: '2026-12-01T10:00',
    venue: 'Hall 1',
  });
  assert.ok(invalid.errors.some((error) => error.includes('End date/time')));
});

test('announcement accepts optional empty link and expiry date', () => {
  const result = validateContent('announcements', {
    title: 'Reminder',
    body: 'Submit the form',
    organizationId,
    category: 'Academic',
    link: '',
    expiryDate: '',
  });
  assert.deepEqual(result.errors, []);
  assert.equal(result.value.expiryDate, null);
});

test('content links must be HTTP or HTTPS', () => {
  const result = validateContent('events', {
    title: 'Open house',
    description: 'Visit the club',
    organizationId,
    category: 'Academic',
    start: '2026-12-01T10:00',
    end: '2026-12-01T12:00',
    venue: 'Hall 1',
    link: 'javascript:alert(1)',
  });
  assert.ok(result.errors.some((error) => error.includes('HTTP or HTTPS')));
});

test('notice requires venue, type, period, and details', () => {
  const result = validateContent('notices', {
    venueName: 'Library',
    noticeType: 'Closure',
    affectedStart: '2026-12-01T08:00',
    affectedEnd: '2026-12-01T17:00',
    details: 'Closed for maintenance',
  });
  assert.deepEqual(result.errors, []);
});
