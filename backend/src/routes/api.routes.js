const express = require('express');
const config = require('../config/default');
const catalog = require('../controllers/catalogController');
const cart = require('../controllers/cartController');
const User = require('../models/User');
const adminRoutes = require('./admin.routes');
const { telegramAuth } = require('../middlewares/auth.middleware');

/** Mini App uchun HTTP API (/api/...) */
const router = express.Router();

router.get('/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// Ochiq: katalog va do'kon ma'lumotlari
router.get('/config', catalog.getConfig);
router.get('/products', catalog.getProducts);
router.get('/stories', catalog.getStories);
router.get('/images/:fileId', catalog.getImage);
router.get('/media/:id', catalog.getMedia);

// Telegram initData bilan himoyalangan
router.get('/me', telegramAuth, (req, res) =>
  res.json({ user: User.toPublic(req.user), isAdmin: config.adminIds.includes(req.tgUser.id) })
);
router.post('/orders', telegramAuth, cart.placeOrder);
router.get('/orders/my', telegramAuth, cart.myOrders);

// Admin panel
router.use('/admin', adminRoutes);

module.exports = router;
