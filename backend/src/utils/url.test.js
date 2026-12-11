const test = require('node:test');
const assert = require('node:assert/strict');
const { isHttpUrl, isOptionalHttpUrl } = require('./url');

test('accepts http and https URLs', () => {
  assert.equal(isHttpUrl('http://example.com'), true);
  assert.equal(isHttpUrl('https://example.com/path?q=1'), true);
});

test('rejects other protocols and malformed values', () => {
  assert.equal(isHttpUrl('javascript:alert(1)'), false);
  assert.equal(isHttpUrl('mailto:test@example.com'), false);
  assert.equal(isHttpUrl('example.com'), false);
  assert.equal(isHttpUrl(''), false);
});

test('optional links allow empty values and validate provided URLs', () => {
  assert.equal(isOptionalHttpUrl(''), true);
  assert.equal(isOptionalHttpUrl(null), true);
  assert.equal(isOptionalHttpUrl('https://example.com'), true);
  assert.equal(isOptionalHttpUrl('javascript:alert(1)'), false);
});
