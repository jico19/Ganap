import { isHttpUrl } from './url.js'

function requireText(values, field, label, errors) {
  if (!String(values[field] || '').trim()) {
    errors.push(`${label} is required.`)
  }
}

function requireDate(values, field, label, errors) {
  if (!values[field]) {
    errors.push(`${label} is required.`)
  } else if (Number.isNaN(Date.parse(values[field]))) {
    errors.push(`${label} must be a valid date.`)
  }
}

function validateLink(values, errors) {
  if (values.link && !isHttpUrl(values.link)) {
    errors.push('Link must be a valid HTTP or HTTPS URL.')
  }
}

export function validateContent(type, values) {
  const errors = []

  if (type === 'events') {
    for (const [field, label] of [
      ['title', 'Title'],
      ['description', 'Description'],
      ['organizationId', 'Organization'],
      ['category', 'Category'],
      ['venue', 'Venue'],
    ]) {
      requireText(values, field, label, errors)
    }
    requireDate(values, 'start', 'Start date/time', errors)
    requireDate(values, 'end', 'End date/time', errors)
    validateLink(values, errors)
    if (values.start && values.end && Date.parse(values.end) < Date.parse(values.start)) {
      errors.push('End date/time must not be before start date/time.')
    }
  } else if (type === 'announcements') {
    for (const [field, label] of [
      ['title', 'Title'],
      ['body', 'Body'],
      ['organizationId', 'Organization'],
      ['category', 'Category'],
    ]) {
      requireText(values, field, label, errors)
    }
    validateLink(values, errors)
  } else if (type === 'notices') {
    for (const [field, label] of [
      ['venueName', 'Venue name'],
      ['noticeType', 'Notice type'],
      ['details', 'Details'],
    ]) {
      requireText(values, field, label, errors)
    }
    requireDate(values, 'affectedStart', 'Affected start', errors)
    requireDate(values, 'affectedEnd', 'Affected end', errors)
    if (
      values.affectedStart &&
      values.affectedEnd &&
      Date.parse(values.affectedEnd) < Date.parse(values.affectedStart)
    ) {
      errors.push('Affected end must not be before affected start.')
    }
  }

  return errors
}
