const config = require('../config/default');
const bot = require('../core/bot');
const Product = require('../models/Product');
const Story = require('../models/Story');
const Media = require('../models/Media');
const { query } = require('../database/connection');
const { streamTelegramFile, TELEGRAM_PREFIX } = require('../utils/media');

/** GET /api/config: Mini App uchun ochiq do'kon sozlamalari */
function getConfig(req, res) {
  const { shop, orderBump } = config;
  res.set('Cache-Control', 'public, max-age=60');
  res.json({
    shopName: shop.name,
    currency: shop.currency,
    botUsername: bot.botInfo?.username || null,
    supportUsername: shop.supportUsername || null,
    phone: shop.phone || null,
    address: shop.address || null,
    workingHours: shop.workingHours || null,
    guaranteeText: shop.guaranteeText || null,
    deliveryNote: shop.deliveryNote || null,
    paymentNote: shop.paymentNote,
    orderBump,
    acceptingOrders: Boolean(config.adminChatId),
  });
}

/** GET /api/products */
async function getProducts(req, res) {
  const products = await Product.listActive();
  // Admin o'zgarishlari darhol ko'rinsin: har safar ETag bilan tekshiriladi (o'zgarmagan bo'lsa 304)
  res.set('Cache-Control', 'no-cache');
  res.json({ products: products.map(Product.toPublic) });
}

/** GET /api/stories */
async function getStories(req, res) {
  const stories = await Story.listActive();
  res.set('Cache-Control', 'no-cache');
  res.json({ stories: stories.map(Story.toPublic) });
}

// Faqat do'konda ishlatilgan rasmlar proksi qilinadi (boshqa fayllarga yo'l yopiq)
const allowedFileIds = new Map();
async function isKnownFileId(fileId) {
  const cached = allowedFileIds.get(fileId);
  if (cached && Date.now() - cached < 10 * 60 * 1000) return true;
  const stored = `${TELEGRAM_PREFIX}${fileId}`;
  const { rows } = await query(
    `SELECT 1 FROM products WHERE image_url = $1
     UNION ALL SELECT 1 FROM stories WHERE image_url = $1 LIMIT 1`,
    [stored]
  );
  if (rows.length) allowedFileIds.set(fileId, Date.now());
  return rows.length > 0;
}

/** GET /api/images/:fileId: Telegram'da saqlangan rasmni ko'rsatadi */
async function getImage(req, res) {
  const { fileId } = req.params;
  if (!(await isKnownFileId(fileId))) {
    res.status(404).end();
    return;
  }
  await streamTelegramFile(fileId, res);
}

/** GET /api/media/:id: admin panelidan yuklangan rasm */
async function getMedia(req, res) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).end();
    return;
  }
  const media = await Media.findById(id);
  if (!media) {
    res.status(404).end();
    return;
  }
  res.set('Content-Type', media.mime);
  res.set('Content-Length', String(media.data.length));
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.set('X-Content-Type-Options', 'nosniff');
  res.end(media.data);
}

module.exports = { getConfig, getProducts, getStories, getImage, getMedia };
