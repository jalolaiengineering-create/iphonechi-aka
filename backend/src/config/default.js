const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

/** Bo'sh yoki "[...]" ko'rinishidagi to'ldirilmagan qiymat bo'sh deb hisoblanadi. */
function str(name, fallback = '') {
  const raw = process.env[name];
  if (raw === undefined || raw === null) return fallback;
  const value = String(raw).trim();
  if (!value || /^\[.*\]$/.test(value)) return fallback;
  return value;
}

function int(name, fallback = null) {
  const value = str(name);
  if (!value) return fallback;
  const n = Number(value.replace(/[\s_]/g, ''));
  return Number.isSafeInteger(n) ? n : fallback;
}

function list(name) {
  return str(name)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function username(name) {
  return str(name)
    .replace(/^https?:\/\/t\.me\//i, '')
    .replace(/^@/, '');
}

const adminChatId = int('ADMIN_CHAT_ID');
const adminIds = new Set(list('ADMIN_IDS').map(Number).filter(Number.isSafeInteger));
if (adminChatId && adminChatId > 0) adminIds.add(adminChatId);

// Cloudinary SDK noto'g'ri CLOUDINARY_URL bilan yuklanganda xato beradi, shuning uchun tekshiramiz.
const cloudinaryUrl = str('CLOUDINARY_URL');
const cloudinaryValid = cloudinaryUrl.startsWith('cloudinary://');
if (!cloudinaryValid) delete process.env.CLOUDINARY_URL;

const bumpTitle = str('ORDER_BUMP_TITLE');
const bumpPrice = int('ORDER_BUMP_PRICE', 0);

const config = {
  env: str('NODE_ENV', 'development'),
  port: int('PORT', 4000),

  botToken: str('BOT_TOKEN'),
  databaseUrl: str('DATABASE_URL'),

  adminChatId,
  adminIds: [...adminIds],

  webAppUrl: str('WEBAPP_URL').replace(/\/+$/, ''),
  webhookDomain: str('WEBHOOK_DOMAIN').replace(/\/+$/, ''),
  corsOrigins: list('CORS_ORIGINS'),

  cloudinaryUrl: cloudinaryValid ? cloudinaryUrl : '',

  shop: {
    name: str('SHOP_NAME', 'IPHONECHI AKA'),
    currency: str('CURRENCY', "so'm"),
    supportUsername: username('SUPPORT_USERNAME'),
    phone: str('SHOP_PHONE'),
    address: str('SHOP_ADDRESS'),
    workingHours: str('WORKING_HOURS'),
    guaranteeText: str('GUARANTEE_TEXT'),
    deliveryNote: str('DELIVERY_NOTE'),
    paymentNote: str(
      'PAYMENT_NOTE',
      "Onlayn to'lov yo'q: menejer siz bilan bog'lanib, buyurtma va to'lovni kelishib oladi."
    ),
  },

  orderBump:
    bumpTitle && bumpPrice > 0
      ? { title: bumpTitle, description: str('ORDER_BUMP_DESCRIPTION'), price: bumpPrice }
      : null,

  limits: {
    initDataMaxAgeSec: int('INIT_DATA_MAX_AGE', 24 * 60 * 60),
    maxQtyPerItem: 10,
    maxDistinctItems: 30,
    ordersPerWindow: 5,
    orderWindowMs: 10 * 60 * 1000,
  },
};

const missing = [
  ['BOT_TOKEN', config.botToken],
  ['DATABASE_URL', config.databaseUrl],
]
  .filter(([, v]) => !v)
  .map(([k]) => k);

if (missing.length) {
  throw new Error(`.env faylida majburiy o'zgaruvchilar yo'q: ${missing.join(', ')}`);
}

module.exports = config;
