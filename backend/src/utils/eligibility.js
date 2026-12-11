const { PUBLIC_STATUS } = require('./lifecycle');

function isEligible(type, record, now = new Date()) {
  if (!record || record.status !== PUBLIC_STATUS) {
    return false;
  }

  const time = now.getTime();

  if (type === 'events') {
    return !record.end || new Date(record.end).getTime() >= time;
  }

  if (type === 'announcements') {
    return !record.expiryDate || new Date(record.expiryDate).getTime() >= time;
  }

  if (type === 'notices') {
    return (
      Boolean(record.affectedStart) &&
      Boolean(record.affectedEnd) &&
      new Date(record.affectedStart).getTime() <= time &&
      new Date(record.affectedEnd).getTime() >= time
    );
  }

  return false;
}

module.exports = { isEligible };
