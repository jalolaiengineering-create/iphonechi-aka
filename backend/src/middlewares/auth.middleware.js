const crypto = require('crypto');
const config = require('../config/default');
const User = require('../models/User');

/**
 * Telegram Mini App initData'sini bot tokeni bilan HMAC-SHA256 orqali tekshiradi.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 * Muvaffaqiyatli bo'lsa { user, authDate } qaytaradi, aks holda null.
 */
function validateInitData(initData, botToken, maxAgeSec) {
  if (!initData || typeof initData !== 'string' || initData.length > 8192) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;

  const entries = [];
  for (const [key, value] of params) {
    if (key !== 'hash') entries.push([key, value]);
  }
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const expected = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest();
  const received = Buffer.from(hash, 'hex');
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;

  const authDate = Number(params.get('auth_date'));
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;

  let user;
  try {
    user = JSON.parse(params.get('user') || 'null');
  } catch {
    return null;
  }
  if (!user || !Number.isSafeInteger(user.id)) return null;

  return { user, authDate };
}

function extractInitData(req) {
  const header = req.get('authorization') || '';
  if (header.startsWith('tma ')) return header.slice(4);
  return req.get('x-telegram-init-data') || '';
}

/** Express middleware: Mini App so'rovini tekshiradi va foydalanuvchini bazadan topadi. */
async function telegramAuth(req, res, next) {
  const data = validateInitData(extractInitData(req), config.botToken, config.limits.initDataMaxAgeSec);
  if (!data) {
    return res.status(401).json({ error: "Avtorizatsiyadan o'tilmadi. Ilovani Telegram ichida qayta oching." });
  }
  try {
    req.tgUser = data.user;
    req.user = await User.upsertFromTelegram(data.user);
    return next();
  } catch (err) {
    return next(err);
  }
}

/** Xabar yuborgan odam admin ro'yxatidami (mahsulot va storislarni boshqarish uchun). */
function isAdmin(ctx) {
  const fromId = ctx.from?.id;
  return Boolean(fromId && config.adminIds.includes(fromId));
}

/** Admin yoki admin guruhi (buyurtma holati tugmalarini guruh a'zolari ham bosa oladi). */
function hasOrderAccess(ctx) {
  return isAdmin(ctx) || Boolean(config.adminChatId && ctx.chat?.id === config.adminChatId);
}

function deny(ctx) {
  if (ctx.callbackQuery) return ctx.answerCbQuery('Bu amal faqat admin uchun').catch(() => {});
  if (ctx.chat?.type === 'private') return ctx.reply('Bu buyruq faqat admin uchun.');
  return undefined;
}

/** Telegraf middleware: faqat adminlarga ruxsat. */
async function adminOnly(ctx, next) {
  return isAdmin(ctx) ? next() : deny(ctx);
}

/** Telegraf middleware: admin yoki admin guruhi. */
async function orderAccess(ctx, next) {
  return hasOrderAccess(ctx) ? next() : deny(ctx);
}

/** Express middleware (telegramAuth'dan keyin): Mini App admin paneli uchun. */
function adminApi(req, res, next) {
  if (req.tgUser && config.adminIds.includes(req.tgUser.id)) return next();
  return res.status(403).json({ error: 'Bu bo\'lim faqat admin uchun' });
}

module.exports = { validateInitData, telegramAuth, isAdmin, hasOrderAccess, adminOnly, orderAccess, adminApi };
