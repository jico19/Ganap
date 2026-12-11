function isHttpUrl(value) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function isOptionalHttpUrl(value) {
  return !value || isHttpUrl(value);
}

module.exports = { isHttpUrl, isOptionalHttpUrl };
