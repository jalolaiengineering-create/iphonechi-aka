const config = require('./config/default');
const logger = require('./utils/logger');
const bot = require('./core/bot');
const db = require('./database/connection');
const { setupBotMeta } = require('./core/setup');
const { createApp, ensureReady, WEBHOOK_PATH, WEBHOOK_SECRET } = require('./app');

/**
 * Serverda ishga tushirish: HTTP API + bot.
 *  - WEBHOOK_DOMAIN yoki Render'ning RENDER_EXTERNAL_URL'i bo'lsa — webhook rejimi (o'zi ulanadi).
 *  - Aks holda (lokal kompyuter) — polling. Bot boshqa joyda webhook bilan ishlayotgan bo'lsa,
 *    polling ishga tushirilmaydi (aks holda production webhook o'chib qoladi).
 */

function webhookBase() {
  return (config.webhookDomain || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
}

async function startWebhook(base) {
  await bot.telegram.setWebhook(`${base}${WEBHOOK_PATH}`, {
    secret_token: WEBHOOK_SECRET,
    allowed_updates: ['message', 'callback_query'],
  });
  logger.info(`Bot webhook rejimida ishlaydi: ${new URL(base).host}`);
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

async function startPolling() {
  const info = await bot.telegram.getWebhookInfo();
  if (info.url && process.env.FORCE_POLLING !== '1') {
    logger.warn(
      `Bot webhook rejimida ishlayapti (${new URL(info.url).host}), lokal polling ishga tushirilmadi — faqat API ishlaydi. ` +
        'Majburan polling: FORCE_POLLING=1 (production webhook o\'chadi!).'
    );
    return false;
  }
  bot
    .launch(() => logger.info('Bot polling rejimida ishga tushdi'))
    .catch((err) => logger.error('Bot ishga tushmadi:', err));
  return true;
}

async function main() {
  await ensureReady();
  logger.info(`Bot: @${bot.botInfo.username}`);

  const app = createApp();
  const server = app.listen(config.port, () => logger.info(`API ishga tushdi: http://localhost:${config.port}/api`));

  const base = webhookBase();
  let botRunning;
  if (base.startsWith('https://')) {
    await startWebhook(base);
    botRunning = true;
  } else {
    botRunning = await startPolling();
  }
  warnAboutConfig();
  if (botRunning) setupBotMeta();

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
