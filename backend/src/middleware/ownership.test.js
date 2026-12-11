const test = require('node:test');
const assert = require('node:assert/strict');
const { canManageOrganization } = require('./ownership');

test('osas can manage any organization', () => {
  assert.equal(canManageOrganization({ role: 'osas', organizationId: null }, 'org-a'), true);
});

test('officer can manage own organization', () => {
  assert.equal(canManageOrganization({ role: 'officer', organizationId: 'org-a' }, 'org-a'), true);
});

test('officer cannot manage another organization', () => {
  assert.equal(canManageOrganization({ role: 'officer', organizationId: 'org-a' }, 'org-b'), false);
});

test('officer without an organization cannot manage one', () => {
  assert.equal(canManageOrganization({ role: 'officer', organizationId: null }, 'org-a'), false);
});

test('missing user or target organization is denied', () => {
  assert.equal(canManageOrganization(null, 'org-a'), false);
  assert.equal(canManageOrganization({ role: 'officer', organizationId: 'org-a' }, null), false);
});
