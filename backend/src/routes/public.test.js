const test = require('node:test');
const assert = require('node:assert/strict');
const { buildQuery } = require('./public');

const organizationId = '507f1f77bcf86cd799439011';

test('keyword and event filters combine with AND', () => {
  const query = buildQuery('events', {
    q: 'Hall',
    organizationId,
    category: 'Academic',
    startFrom: '2026-12-01',
    startTo: '2026-12-01',
  });

  assert.deepEqual(query.$and[0], { status: 'published' });
  assert.match(query.$and[1].$or[0].title.$regex.source, /Hall/);
  assert.deepEqual(query.$and[2], { organizationId });
  assert.deepEqual(query.$and[3], { category: 'Academic' });
  assert.equal(query.$and[4].start.$gte.toISOString(), '2026-12-01T00:00:00.000Z');
  assert.equal(query.$and[5].start.$lte.toISOString(), '2026-12-01T23:59:59.999Z');
});

test('notices match keywords but do not answer organization or category filters', () => {
  const search = buildQuery('notices', { q: 'Library' });
  assert.equal(search.$and.length, 2);

  const filtered = buildQuery('notices', { category: 'Academic' });
  assert.deepEqual(filtered.$and.at(-1), { _id: null });
});
