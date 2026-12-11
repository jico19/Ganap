function requireOsas(req, res, next) {
  if (req.user?.role !== 'osas') {
    return res.status(403).json({ error: 'OSAS access required.' });
  }

  return next();
}

module.exports = requireOsas;
