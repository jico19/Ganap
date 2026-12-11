const mongoose = require('mongoose');
const { isOptionalHttpUrl } = require('./url');

function readText(body, field, label, errors, required = true) {
  const value = typeof body[field] === 'string' ? body[field].trim() : '';
  if (!value) {
    if (required) {
      errors.push(`${label} is required.`);
    }
    return required ? '' : value;
  }
  return value;
}

function readDate(body, field, label, errors, required = true) {
  const raw = body[field];
  if (raw === undefined || raw === null || raw === '') {
    if (required) {
      errors.push(`${label} is required.`);
    }
    return null;
  }

  const time = Date.parse(raw);
  if (Number.isNaN(time)) {
    errors.push(`${label} must be a valid date.`);
    return null;
  }
  return new Date(time).toISOString();
}

function readOrganization(body, errors) {
  const id = body.organizationId;
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    errors.push('Organization is required.');
    return null;
  }
  return id;
}

function validateContent(type, body) {
  const errors = [];
  const value = {};
  const input = body && typeof body === 'object' ? body : {};

  if (type === 'events') {
    value.title = readText(input, 'title', 'Title', errors);
    value.description = readText(input, 'description', 'Description', errors);
    value.organizationId = readOrganization(input, errors);
    value.category = readText(input, 'category', 'Category', errors);
    value.start = readDate(input, 'start', 'Start date/time', errors);
    value.end = readDate(input, 'end', 'End date/time', errors);
    value.venue = readText(input, 'venue', 'Venue', errors);
    value.link = readText(input, 'link', 'Link', errors, false);
    if (value.link && !isOptionalHttpUrl(value.link)) {
      errors.push('Link must be a valid HTTP or HTTPS URL.');
    }
    if (value.start && value.end && Date.parse(value.end) < Date.parse(value.start)) {
      errors.push('End date/time must not be before start date/time.');
    }
    return { errors, value };
  }

  if (type === 'announcements') {
    value.title = readText(input, 'title', 'Title', errors);
    value.body = readText(input, 'body', 'Body', errors);
    value.organizationId = readOrganization(input, errors);
    value.category = readText(input, 'category', 'Category', errors);
    value.link = readText(input, 'link', 'Link', errors, false);
    value.expiryDate = readDate(input, 'expiryDate', 'Expiry date', errors, false);
    if (value.link && !isOptionalHttpUrl(value.link)) {
      errors.push('Link must be a valid HTTP or HTTPS URL.');
    }
    return { errors, value };
  }

  if (type === 'notices') {
    value.venueName = readText(input, 'venueName', 'Venue name', errors);
    value.noticeType = readText(input, 'noticeType', 'Notice type', errors);
    value.affectedStart = readDate(input, 'affectedStart', 'Affected start', errors);
    value.affectedEnd = readDate(input, 'affectedEnd', 'Affected end', errors);
    value.details = readText(input, 'details', 'Details', errors);
    if (
      value.affectedStart &&
      value.affectedEnd &&
      Date.parse(value.affectedEnd) < Date.parse(value.affectedStart)
    ) {
      errors.push('Affected end must not be before affected start.');
    }
    return { errors, value };
  }

  return { errors: ['Unknown content type.'], value };
}

module.exports = { validateContent };
