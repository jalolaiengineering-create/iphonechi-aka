const config = require('../config/default');
const bot = require('../core/bot');
const logger = require('../utils/logger');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const { cleanText, httpError } = require('../utils/format');
const { withRetry } = require('../utils/retry');
const { orderAdminKeyboard } = require('../utils/keyboards');
const { adminOrderText, customerCreatedText } = require('../utils/orderMessages');

const { limits } = config;

/**
 * Savatchani serverda qayta hisoblaydi: narxlar faqat bazadan olinadi,
 * frontenddan kelgan summaga ishonilmaydi.
 */
async function calculateOrder(rawItems, withBump) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) throw httpError(400, "Savatcha bo'sh");

  const qtyById = new Map();
  for (const item of rawItems) {
    const id = Number(item?.productId);
    const qty = Number(item?.qty);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(qty) || qty <= 0) {
      throw httpError(400, "Savatchadagi ma'lumot noto'g'ri");
    }
    qtyById.set(id, (qtyById.get(id) || 0) + qty);
  }
  if (qtyById.size > limits.maxDistinctItems) throw httpError(400, "Savatchada mahsulot juda ko'p");

  const products = await Product.findByIds([...qtyById.keys()]);
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines = [];
  const unavailable = [];
  for (const [id, qty] of qtyById) {
    const product = byId.get(id);
    if (!product || !product.is_active || !product.in_stock) {
      unavailable.push({ id, name: product?.name || `#${id}` });
      continue;
    }
    if (qty > limits.maxQtyPerItem) {
      throw httpError(400, `Bitta mahsulotdan ko'pi bilan ${limits.maxQtyPerItem} dona buyurtma qilish mumkin`);
    }
    lines.push({ productId: id, name: product.name, price: product.price, qty });
  }

  if (unavailable.length) {
    throw httpError(
      409,
      `Hozir mavjud emas: ${unavailable.map((u) => u.name).join(', ')}. Savatchadan olib tashlang.`,
      { unavailable: unavailable.map((u) => u.id) }
    );
  }

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const bump = withBump && config.orderBump ? { title: config.orderBump.title, price: config.orderBump.price } : null;
  const total = subtotal + (bump ? bump.price : 0);
  return { lines, subtotal, bump, total };
}

function normalizePhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length === 9) return `+998${digits}`; // 90 123 45 67
  if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return null;
}

function validateCustomer(body) {
  const customerName = cleanText(body.customerName, 80);
  if (customerName.length < 2) throw httpError(400, 'Ismingizni kiriting');

  const phone = normalizePhone(body.phone);
  if (!phone) throw httpError(400, "Telefon raqamni to'g'ri kiriting");

  const deliveryType = body.deliveryType;
  if (deliveryType !== 'delivery' && deliveryType !== 'pickup') {
    throw httpError(400, 'Yetkazib berish usulini tanlang');
  }

  const address = cleanText(body.address, 300, { multiline: true });
  if (deliveryType === 'delivery' && address.length < 5) throw httpError(400, 'Yetkazib berish manzilini kiriting');

  const comment = cleanText(body.comment, 500, { multiline: true });
  return { customerName, phone, deliveryType, address: deliveryType === 'delivery' ? address : '', comment };
}

// Spamdan himoya: bitta foydalanuvchi qisqa vaqtda juda ko'p buyurtma bera olmaydi
const recentOrders = new Map();
function isRateLimited(telegramId) {
  const now = Date.now();
  const timestamps = (recentOrders.get(telegramId) || []).filter((t) => now - t < limits.orderWindowMs);
  if (timestamps.length >= limits.ordersPerWindow) {
    recentOrders.set(telegramId, timestamps);
    return true;
  }
  timestamps.push(now);
  recentOrders.set(telegramId, timestamps);
  return false;
}

async function notifyAdmin(order) {
  const message = await withRetry(() =>
    bot.telegram.sendMessage(config.adminChatId, adminOrderText(order), {
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      ...orderAdminKeyboard(order),
    })
  );
  await Order.setAdminMessage(order.id, message.chat.id, message.message_id);
}

async function notifyCustomer(order) {
  await withRetry(() =>
    bot.telegram.sendMessage(order.telegram_id, customerCreatedText(order), { parse_mode: 'HTML' })
  );
}

/** POST /api/orders */
async function placeOrder(req, res) {
  if (!config.adminChatId) {
    logger.warn("Buyurtma rad etildi: ADMIN_CHAT_ID sozlanmagan");
    throw httpError(503, "Do'kon hali buyurtma qabul qilishga sozlanmagan. Birozdan so'ng urinib ko'ring.");
  }

  const body = req.body || {};
  const customer = validateCustomer(body);
  const calc = await calculateOrder(body.items, Boolean(body.orderBump));

  if (isRateLimited(req.user.telegram_id)) {
    throw httpError(429, "Juda ko'p buyurtma yuborildi. Birozdan so'ng urinib ko'ring.");
  }

  const order = await Order.create({ userId: req.user.id, ...customer, ...calc });
  await User.setPhone(req.user.id, customer.phone).catch(() => {});

  try {
    await notifyAdmin(order);
  } catch (err) {
    logger.error(`#${order.id} buyurtmani adminga yuborib bo'lmadi:`, err);
  }
  notifyCustomer(order).catch((err) => logger.warn(`#${order.id} mijozga xabar yuborilmadi:`, err.message));

  logger.info(`Yangi buyurtma #${order.id} (${order.total})`);
  res.status(201).json({ order: Order.toPublic(order) });
}

/** GET /api/orders/my */
async function myOrders(req, res) {
  const orders = await Order.listByUser(req.user.id, 30);
  res.json({ orders: orders.map(Order.toPublic) });
}

module.exports = { calculateOrder, placeOrder, myOrders, normalizePhone };
