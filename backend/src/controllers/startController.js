const config = require('../config/default');
const logger = require('../utils/logger');
const User = require('../models/User');
const { shopKeyboard } = require('../utils/keyboards');
const { escapeHtml } = require('../utils/format');
const { isAdmin } = require('../middlewares/auth.middleware');

function hasWebApp() {
  return config.webAppUrl.startsWith('https://');
}

async function handleStart(ctx) {
  if (ctx.from) {
    await User.upsertFromTelegram(ctx.from).catch((err) => logger.error('Foydalanuvchini saqlashda xato:', err));
  }
  const name = escapeHtml(ctx.from?.first_name || "do'st");
  const lines = [
    `Assalomu alaykum, <b>${name}</b>! 👋`,
    '',
    `<b>${escapeHtml(config.shop.name)}</b> do'koniga xush kelibsiz.`,
    "Telefonni tanlang, savatchaga qo'shing va buyurtma bering — menejerimiz siz bilan tez orada bog'lanadi.",
  ];
  if (isAdmin(ctx)) {
    lines.push('', '🔐 Siz adminsiz. Boshqaruv: /admin');
    if (!hasWebApp()) lines.push("⚙️ Mini App manzili hali ulanmagan: .env faylida WEBAPP_URL ni to'ldiring.");
  }
  await ctx.replyWithHTML(lines.join('\n'), shopKeyboard(config.webAppUrl, config.shop.supportUsername));
}

async function handleHelp(ctx) {
  const lines = [
    '<b>Qanday buyurtma beriladi?</b>',
    "1. «Do'konni ochish» tugmasini bosing",
    "2. Telefonni tanlab, savatchaga qo'shing",
    "3. Savatchada ma'lumotlaringizni kiritib, «Buyurtma berish»ni bosing",
    '',
    "Buyurtma menejerga boradi va u siz bilan bog'lanadi.",
  ];
  if (config.shop.phone) lines.push('', `📞 ${escapeHtml(config.shop.phone)}`);
  if (config.shop.address) lines.push(`📍 ${escapeHtml(config.shop.address)}`);
  if (config.shop.workingHours) lines.push(`🕒 ${escapeHtml(config.shop.workingHours)}`);
  await ctx.replyWithHTML(lines.join('\n'), shopKeyboard(config.webAppUrl, config.shop.supportUsername));
}

/** Sozlash uchun: foydalanuvchi va chat ID'sini ko'rsatadi. */
async function handleMyId(ctx) {
  const lines = [`👤 Sizning ID: <code>${ctx.from.id}</code>`];
  if (ctx.chat.type !== 'private') lines.push(`👥 Shu guruh ID: <code>${ctx.chat.id}</code>`);
  lines.push('', "Shu raqamni backend .env faylidagi ADMIN_CHAT_ID ga yozing.");
  await ctx.replyWithHTML(lines.join('\n'));
}

/** Boshqa har qanday xabarga javob (faqat shaxsiy chatda). */
async function handleFallback(ctx) {
  if (ctx.chat?.type !== 'private') return;

  // Mini App'dagi "raqamni ulashish" tugmasi kontaktni botga yuboradi: jim saqlaymiz
  const contact = ctx.message?.contact;
  if (contact) {
    if (contact.user_id === ctx.from.id) {
      try {
        const user = await User.upsertFromTelegram(ctx.from);
        await User.setPhone(user.id, `+${String(contact.phone_number).replace(/\D/g, '')}`);
      } catch (err) {
        logger.error('Kontaktni saqlashda xato:', err);
      }
    }
    return;
  }

  const kb = shopKeyboard(config.webAppUrl, config.shop.supportUsername);
  await ctx.reply(
    hasWebApp()
      ? "Telefonlarni ko'rish va buyurtma berish uchun pastdagi tugmani bosing 👇"
      : 'Yordam uchun /help buyrug\'ini yuboring.',
    kb
  );
}

module.exports = { handleStart, handleHelp, handleMyId, handleFallback };
