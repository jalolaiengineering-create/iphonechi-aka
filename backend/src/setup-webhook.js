/**
 * Botni webhook rejimiga o'tkazadi (Vercel yoki boshqa HTTPS server uchun).
 *   npm run webhook:set -- https://sizning-backend.vercel.app
 *   npm run webhook:delete            (polling rejimiga qaytish)
 * Bot buyruqlari va Mini App menyu tugmasi ham (WEBAPP_URL bo'yicha) sozlanadi.
 */
const config = require('./config/default');
const bot = require('./core/bot');
const { setupBotMeta } = require('./core/setup');
const { WEBHOOK_PATH, WEBHOOK_SECRET } = require('./app');
const { close } = require('./database/connection');

async function main() {
  if (process.argv.includes('--delete')) {
    await bot.telegram.deleteWebhook();
    console.log("Webhook o'chirildi: endi botni polling rejimida (npm start) ishlatish mumkin.");
    return;
  }

  const base = (process.argv[2] || '').replace(/\/+$/, '');
  if (!base.startsWith('https://')) {
    throw new Error('Backend manzilini bering: npm run webhook:set -- https://sizning-backend.vercel.app');
  }

  // Avval backend javob berayotganini tekshiramiz
  const health = await fetch(`${base}/api/health`).catch(() => null);
  if (!health || !health.ok) throw new Error(`${base}/api/health javob bermadi — backend joylanganini tekshiring`);

  await bot.telegram.setWebhook(`${base}${WEBHOOK_PATH}`, {
    secret_token: WEBHOOK_SECRET,
    allowed_updates: ['message', 'callback_query'],
  });
  await setupBotMeta();

  const info = await bot.telegram.getWebhookInfo();
  console.log(`Webhook o'rnatildi: ${new URL(info.url).host} (kutilayotgan update: ${info.pending_update_count})`);
  if (!config.webAppUrl) console.log("Eslatma: WEBAPP_URL bo'sh — menyu tugmasi ulanmadi.");
}

main()
  .catch((err) => {
    console.error('Xato:', err.message);
    process.exitCode = 1;
  })
  .finally(() => close().catch(() => {}));
