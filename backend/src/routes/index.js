const { Router } = require('express');
const mongoose = require('mongoose');

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

router.use('/auth', require('./auth'));
router.use('/management', require('./management'));
router.use('/public', require('./public'));
router.use('/content', require('./content'));
router.use('/organizations', require('./organizations'));
router.use('/users', require('./users'));

module.exports = router;
