const { env } = require('../config/env');

function notFound(_req, res) {
  res.status(404).json({ error: 'Not found' });
}

function statusFor(err) {
  if (err.name === 'ValidationError') return 400;
  if (err.code === 11000) return 409;
  return err.status || 500;
}

function errorHandler(err, _req, res, _next) {
  const status = statusFor(err);

  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    error: status >= 500 && env === 'production' ? 'Internal server error' : err.message,
  });
}

module.exports = { notFound, errorHandler };
