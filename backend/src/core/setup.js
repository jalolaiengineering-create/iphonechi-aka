const config = require('../config/default');
const logger = require('../utils/logger');
const bot = require('./bot');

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

/** Bot buyruqlari ro'yxati va pastki menyu tugmasini (Mini App) sozlaydi. */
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
    logger.warn("Bot menyusini sozlab bo'lmadi:", err.message);
  }
}

module.exports = { setupBotMeta };
