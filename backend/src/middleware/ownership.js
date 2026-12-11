function canManageOrganization(user, organizationId) {
  if (!user) {
    return false;
  }
  if (user.role === 'osas') {
    return true;
  }
  if (user.role !== 'officer' || !user.organizationId || !organizationId) {
    return false;
  }

  return String(user.organizationId) === String(organizationId);
}

module.exports = { canManageOrganization };
