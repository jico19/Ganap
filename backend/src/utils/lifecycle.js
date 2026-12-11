const STATUSES = ['draft', 'pending', 'rejected', 'published', 'archived'];
const PUBLIC_STATUS = 'published';

function isValidStatus(status) {
  return STATUSES.includes(status);
}

function isPublicStatus(status) {
  return status === PUBLIC_STATUS;
}

function canEditContent({ status, role, ownsRecord }) {
  if (status === 'archived') {
    return false;
  }
  if (role === 'osas') {
    return true;
  }
  return Boolean(ownsRecord) && ['draft', 'rejected', 'published'].includes(status);
}

function canDeleteContent({ status, role, ownsRecord }) {
  if (role === 'osas') {
    return true;
  }
  return role === 'officer' && Boolean(ownsRecord) && status !== 'pending';
}

function statusAfterEdit(status) {
  return status === 'published' ? 'pending' : status;
}

function canTransition({ from, to, role, ownsRecord, directPublish = false }) {
  if (!isValidStatus(from) || !isValidStatus(to) || from === 'archived') {
    return false;
  }

  if (role === 'osas') {
    return (
      (from === 'draft' && (to === 'pending' || (directPublish && to === 'published'))) ||
      (from === 'rejected' && to === 'pending') ||
      (from === 'pending' && (to === 'published' || to === 'rejected')) ||
      to === 'archived'
    );
  }

  if (role !== 'officer' || !ownsRecord) {
    return false;
  }

  return (
    ((from === 'draft' || from === 'rejected') && to === 'pending') ||
    (from === 'published' && to === 'archived')
  );
}

module.exports = {
  STATUSES,
  PUBLIC_STATUS,
  isValidStatus,
  isPublicStatus,
  canEditContent,
  canDeleteContent,
  statusAfterEdit,
  canTransition,
};
