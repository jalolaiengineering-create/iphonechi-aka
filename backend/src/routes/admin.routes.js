const express = require('express');
const admin = require('../controllers/adminApiController');
const { telegramAuth, adminApi } = require('../middlewares/auth.middleware');

/** Mini App admin paneli: /api/admin/... (Telegram initData + admin ID tekshiruvi) */
const router = express.Router();

router.use(telegramAuth, adminApi);

router.get('/orders', admin.listOrders);
router.post('/orders/:id/status', admin.setOrderStatus);

router.get('/products', admin.listProducts);
router.post('/products', admin.createProduct);
router.patch('/products/:id', admin.updateProduct);
router.delete('/products/:id', admin.deleteProduct);

router.post(
  '/media',
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' }),
  admin.uploadMedia
);

router.get('/stories', admin.listStories);
router.post('/stories', admin.createStory);
router.delete('/stories/:id', admin.deleteStory);

module.exports = router;
