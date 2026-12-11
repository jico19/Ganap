const test = require('node:test');
const assert = require('node:assert/strict');
const {
  isValidStatus,
  isPublicStatus,
  canEditContent,
  canDeleteContent,
  statusAfterEdit,
  canTransition,
} = require('./lifecycle');

test('only published is publicly visible', () => {
  assert.equal(isPublicStatus('published'), true);
  for (const status of ['draft', 'pending', 'rejected', 'archived']) {
    assert.equal(isPublicStatus(status), false);
  }
});

test('status validation rejects unknown values', () => {
  assert.equal(isValidStatus('pending'), true);
  assert.equal(isValidStatus('ready'), false);
});

test('officer can edit own draft, rejected, and published records only', () => {
  assert.equal(canEditContent({ status: 'draft', role: 'officer', ownsRecord: true }), true);
  assert.equal(canEditContent({ status: 'rejected', role: 'officer', ownsRecord: true }), true);
  assert.equal(canEditContent({ status: 'published', role: 'officer', ownsRecord: true }), true);
  assert.equal(canEditContent({ status: 'pending', role: 'officer', ownsRecord: true }), false);
  assert.equal(canEditContent({ status: 'archived', role: 'officer', ownsRecord: true }), false);
  assert.equal(canEditContent({ status: 'draft', role: 'officer', ownsRecord: false }), false);
});

test('editing a published record returns it to pending', () => {
  assert.equal(statusAfterEdit('published'), 'pending');
  assert.equal(statusAfterEdit('draft'), 'draft');
});

test('officer transitions are limited to own records', () => {
  assert.equal(canTransition({ from: 'draft', to: 'pending', role: 'officer', ownsRecord: true }), true);
  assert.equal(canTransition({ from: 'rejected', to: 'pending', role: 'officer', ownsRecord: true }), true);
  assert.equal(canTransition({ from: 'published', to: 'archived', role: 'officer', ownsRecord: true }), true);
  assert.equal(canTransition({ from: 'draft', to: 'pending', role: 'officer', ownsRecord: false }), false);
  assert.equal(canTransition({ from: 'pending', to: 'published', role: 'officer', ownsRecord: true }), false);
});

test('osas can approve, reject, and archive any non-archived record', () => {
  assert.equal(canTransition({ from: 'pending', to: 'published', role: 'osas', ownsRecord: false }), true);
  assert.equal(canTransition({ from: 'pending', to: 'rejected', role: 'osas', ownsRecord: false }), true);
  assert.equal(canTransition({ from: 'published', to: 'archived', role: 'osas', ownsRecord: false }), true);
  assert.equal(canTransition({ from: 'archived', to: 'draft', role: 'osas', ownsRecord: false }), false);
});

test('direct publish is only allowed when explicitly enabled', () => {
  assert.equal(
    canTransition({ from: 'draft', to: 'published', role: 'osas', ownsRecord: false }),
    false,
  );
  assert.equal(
    canTransition({ from: 'draft', to: 'published', role: 'osas', ownsRecord: false, directPublish: true }),
    true,
  );
});

test('delete content respects ownership, pending state, and osas role', () => {
  assert.equal(canDeleteContent({ status: 'draft', role: 'officer', ownsRecord: true }), true);
  assert.equal(canDeleteContent({ status: 'archived', role: 'officer', ownsRecord: true }), true);
  assert.equal(canDeleteContent({ status: 'pending', role: 'officer', ownsRecord: true }), false);
  assert.equal(canDeleteContent({ status: 'draft', role: 'officer', ownsRecord: false }), false);
  assert.equal(canDeleteContent({ status: 'pending', role: 'osas', ownsRecord: false }), true);
});
