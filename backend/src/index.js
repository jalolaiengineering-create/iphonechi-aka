const crypto = require('crypto');
const express = require('express');
const cors = require('cors');

const config = require('./config/default');
const logger = require('./utils/logger');
const bot = require('./core/bot');
const db = require('./database/connection');
const apiRoutes = require('./routes/api.routes');
const registerBotRoutes = require('./routes/bot.routes');

const USER_COMMANDS = [
  { command: 'start', description: "Do'konni ochish" },
  { command: 'help', description: 'Qanday buyurtma beriladi' },
];

const ADMIN_COMMANDS = [
  ...USER_COMMANDS,
  { command: 'admin', description: 'Admin panel' },
  { command: 'add', description: "Mahsulot qo'shish" },
  { command: 'products', description: 'Mahsulotlar' },
  { command: 'story', description: "Storis qo'shish" },
  { command: 'stories', description: 'Storislar' },
  { command: 'orders', description: 'Buyurtmalar' },
  { command: 'cancel', description: 'Bekor qilish' },
];

/** Bot menyusi va buyruqlarini sozlaydi. */
async function setupBotMeta() {
  try {
    await bot.telegram.setMyCommands(USER_COMMANDS);
    for (const adminId of config.adminIds) {
      await bot.telegram
        .setMyCommands(ADMIN_COMMANDS, { scope: { type: 'chat', chat_id: adminId } })
        .catch(() => {}); // admin botni hali /start qilmagan bo'lishi mumkin
    }
    if (config.webAppUrl.startsWith('https://')) {
      await bot.telegram.setChatMenuButton({
        menuButton: { type: 'web_app', text: "Do'kon", web_app: { url: config.webAppUrl } },
      });
      logger.info(`Bot menyusi Mini App'ga ulandi: ${config.webAppUrl}`);
    }
  } catch (err) {
    logger.warn('Bot menyusini sozlab bo\'lmadi:', err.message);
  }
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

function warnAboutConfig() {
  if (!config.adminChatId) {
    logger.warn("ADMIN_CHAT_ID sozlanmagan: buyurtmalar qabul qilinmaydi. Botga /myid yuborib ID'ni bilib oling.");
  }
  if (!config.adminIds.length) {
    logger.warn("Admin yo'q: mahsulot qo'shish uchun ADMIN_IDS yoki shaxsiy ADMIN_CHAT_ID ni to'ldiring.");
  }
  if (!config.webAppUrl) {
    logger.warn("WEBAPP_URL bo'sh: bot menyusiga Mini App ulanmaydi.");
  }
}

async function main() {
  await db.migrate();

  bot.botInfo = await bot.telegram.getMe();
  logger.info(`Bot: @${bot.botInfo.username}`);
  registerBotRoutes(bot);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors(corsOptions()));
  app.use(express.json({ limit: '50kb' }));
  app.use('/api', apiRoutes);

  if (config.webhookDomain) {
    const secret = crypto.createHash('sha256').update(config.botToken).digest('hex');
    app.use(
      await bot.createWebhook({
        domain: config.webhookDomain,
        path: `/telegram/${secret.slice(0, 32)}`,
        secret_token: secret.slice(32),
      })
    );
    logger.info('Bot webhook rejimida ishlaydi');
  }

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

  const server = app.listen(config.port, () => logger.info(`API ishga tushdi: http://localhost:${config.port}/api`));

  if (!config.webhookDomain) {
    bot
      .launch(() => logger.info('Bot polling rejimida ishga tushdi'))
      .catch((err) => logger.error('Bot ishga tushmadi:', err));
  }

  warnAboutConfig();
  setupBotMeta();

  const shutdown = async (signal) => {
    logger.info(`${signal}: to'xtatilmoqda...`);
    try {
      bot.stop(signal);
    } catch {
      // bot ishlamayotgan bo'lishi mumkin
    }
    server.close();
    await db.close().catch(() => {});
    process.exit(0);
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.error('Ishga tushirishda xato:', err);
  process.exit(1);
});
