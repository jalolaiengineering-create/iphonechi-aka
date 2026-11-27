const logger = require('../utils/logger');
const start = require('../controllers/startController');
const admin = require('../controllers/adminController');
const { adminOnly, orderAccess } = require('../middlewares/auth.middleware');

/** Barcha bot handlerlarini bitta joyda ro'yxatdan o'tkazadi. */
function registerBotRoutes(bot) {
  bot.catch((err, ctx) => {
    logger.error(`Bot xatosi (${ctx.updateType}):`, err);
    if (ctx.chat?.type === 'private') {
      ctx.reply("⚠️ Xatolik yuz berdi. Qaytadan urinib ko'ring.").catch(() => {});
    }
  });

  // Hamma uchun
  bot.start(start.handleStart);
  bot.help(start.handleHelp);
  bot.command('myid', start.handleMyId);
  bot.command('cancel', admin.cancel);

  // Admin: mahsulot va storislar
  bot.command('admin', adminOnly, admin.help);
  bot.command('add', adminOnly, admin.startAddProduct);
  bot.command('products', adminOnly, admin.listProducts);
  bot.command('story', adminOnly, admin.startAddStory);
  bot.command('stories', adminOnly, admin.listStories);

  // Admin yoki admin guruhi: buyurtmalar
  bot.command('orders', orderAccess, admin.listOrders);

  // Inline tugmalar
  bot.action('noop', (ctx) => ctx.answerCbQuery());
  bot.action(/^o:(accepted|shipping|done|cancelled):(\d+)$/, orderAccess, admin.onOrderStatus);
  bot.action(/^ov:(\d+)$/, orderAccess, admin.onOrderView);
  bot.action(/^p:(list|view|back|price|old|photo|stock|del|delok|add)(?::(\d+))?$/, adminOnly, admin.onProductAction);
  bot.action(/^s:(del|add)(?::(\d+))?$/, adminOnly, admin.onStoryAction);
  bot.action(/^add:(cat|save|cancel)(?::(\d+))?$/, adminOnly, admin.onAddAction);

  // Admin bosqichma-bosqich kiritayotgan ma'lumotlar, keyin umumiy javob
  bot.on('message', admin.handleSessionMessage, start.handleFallback);
}

module.exports = registerBotRoutes;
