const crypto = require('crypto');
const express = require('express');
const cors = require('cors');

const config = require('./config/default');
const logger = require('./utils/logger');
const bot = require('./core/bot');
const db = require('./database/connection');
const apiRoutes = require('./routes/api.routes');
const registerBotRoutes = require('./routes/bot.routes');

/**
 * Express ilovasi: Mini App API + Telegram webhook.
 * Lokal ishga tushirish (src/index.js) ham, Vercel (api/index.js) ham shu moduldan foydalanadi.
 */

registerBotRoutes(bot);

// Webhook manzili va maxfiy kaliti bot tokenidan hosil qilinadi (tokenning o'zi oshkor bo'lmaydi)
const tokenHash = crypto.createHash('sha256').update(config.botToken).digest('hex');
const WEBHOOK_PATH = `/telegram/${tokenHash.slice(0, 32)}`;
const WEBHOOK_SECRET = tokenHash.slice(32);

// Baza jadvallari va bot ma'lumoti: har bir nusxada bir marta tayyorlanadi
let readyPromise = null;
function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await db.migrate();
      if (!bot.botInfo) bot.botInfo = await bot.telegram.getMe();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

function corsOptions() {
  const allowed = new Set(config.corsOrigins);
  if (config.webAppUrl) {
    try {
      allowed.add(new URL(config.webAppUrl).origin);
    } catch {
      logger.warn("WEBAPP_URL noto'g'ri formatda");
    }
  }
  return {
    // Ro'yxat bo'sh bo'lsa hamma manzilga ruxsat (avtorizatsiya cookie emas, initData orqali)
    origin: allowed.size ? [...allowed] : true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  };
}

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors(corsOptions()));
  app.use(express.json({ limit: '50kb' }));

  app.use(async (req, res, next) => {
    try {
      await ensureReady();
      next();
    } catch (err) {
      next(err);
    }
  });

  // Telegram webhook (faqat Telegram yuborgan maxfiy kalit bilan)
  app.post(WEBHOOK_PATH, async (req, res, next) => {
    if (req.get('x-telegram-bot-api-secret-token') !== WEBHOOK_SECRET) return res.status(401).end();
    try {
      // Javob Telegram'ga update to'liq qayta ishlangandan keyin qaytadi (serverless uchun muhim)
      await bot.handleUpdate(req.body);
      res.status(200).end();
    } catch (err) {
      next(err);
    }
    return undefined;
  });

  app.get('/', (req, res) => res.json({ ok: true, service: 'iphonechi-aka-api' }));
  app.use('/api', apiRoutes);

  app.use((req, res) => res.status(404).json({ error: 'Topilmadi' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
      return res.status(err.status || 400).json({ error: "Noto'g'ri so'rov" });
    }
    const status = err.status || err.statusCode || 500;
    const exposed = Boolean(err.expose) || status < 500;
    if (!exposed) logger.error(`API xatosi ${req.method} ${req.path}:`, err);
    if (res.headersSent) return res.end();
    return res.status(status).json({
      error: exposed ? err.message : "Serverda xatolik yuz berdi. Birozdan so'ng urinib ko'ring.",
      ...(err.details || {}),
    });
  });

  return app;
}

module.exports = { createApp, ensureReady, WEBHOOK_PATH, WEBHOOK_SECRET };
