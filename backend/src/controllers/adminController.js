const config = require('../config/default');
const bot = require('../core/bot');
const logger = require('../utils/logger');
const Product = require('../models/Product');
const Story = require('../models/Story');
const Order = require('../models/Order');
const kb = require('../utils/keyboards');
const { escapeHtml, formatPrice, parseAmount, cleanText } = require('../utils/format');
const { saveTelegramPhoto, telegramPhotoInput } = require('../utils/media');
const { adminOrderText, customerStatusText, shortOrderLine, statusLabel } = require('../utils/orderMessages');
const { isAdmin } = require('../middlewares/auth.middleware');
const { withRetry } = require('../utils/retry');

const PAGE_SIZE = 8;
const SESSION_TTL = 30 * 60 * 1000;

// ---------- Admin suhbat holati (bosqichma-bosqich kiritish) ----------
const sessions = new Map();

function getSession(userId) {
  const session = sessions.get(userId);
  if (!session) return null;
  if (Date.now() - session.updatedAt > SESSION_TTL) {
    sessions.delete(userId);
    return null;
  }
  return session;
}

function setSession(userId, session) {
  sessions.set(userId, { ...session, updatedAt: Date.now() });
}

function clearSession(userId) {
  return sessions.delete(userId);
}

function photoFileId(message) {
  if (message.photo?.length) return message.photo[message.photo.length - 1].file_id;
  if (message.document?.mime_type?.startsWith('image/')) return message.document.file_id;
  return null;
}

const HELP = [
  '🔐 <b>Admin panel</b>',
  '',
  "/add — yangi mahsulot qo'shish",
  "/products — mahsulotlar: narx, rasm, mavjudlik, o'chirish",
  "/story — bosh sahifaga storis qo'shish",
  '/stories — storislar ro\'yxati',
  "/orders — oxirgi buyurtmalar",
  '/myid — ID raqamingiz',
  '/cancel — joriy amalni bekor qilish',
  '',
  "📱 Xuddi shu ishlarni Mini App ichida ham qilish mumkin: Profil → Admin panel.",
  '',
  `Buyurtmalar shu chatga keladi: <code>${config.adminChatId || 'ADMIN_CHAT_ID sozlanmagan'}</code>`,
].join('\n');

async function help(ctx) {
  await ctx.replyWithHTML(HELP);
}

async function cancel(ctx) {
  const had = ctx.from ? clearSession(ctx.from.id) : false;
  await ctx.reply(had ? '❌ Bekor qilindi.' : "Faol amal yo'q.");
}

// ---------- Mahsulot kartochkasi ----------
function productCaption(p, { maxSpecs = 8, withDescription = true } = {}) {
  const lines = [`<b>${escapeHtml(p.name)}</b>`, `🗂 ${escapeHtml(p.category || 'Boshqa')}`, `💰 ${formatPrice(p.price)}`];
  if (p.old_price) lines.push(`🏷 Eski narx: <s>${formatPrice(p.old_price)}</s>`);
  if (p.in_stock === false) lines.push('⛔ Tugagan');
  const specs = Array.isArray(p.specs) ? p.specs.slice(0, maxSpecs) : [];
  if (specs.length) lines.push('', ...specs.map((s) => `• ${escapeHtml(s)}`));
  if (withDescription && p.description) lines.push('', escapeHtml(String(p.description).slice(0, 300)));
  return lines.join('\n');
}

/** Telegram rasm izohi 1024 belgidan oshmasin. */
function fitCaption(p) {
  let caption = productCaption(p);
  if (caption.length > 1000) caption = productCaption(p, { withDescription: false });
  if (caption.length > 1000) caption = productCaption(p, { withDescription: false, maxSpecs: 3 });
  return caption;
}

async function sendProductCard(ctx, product) {
  const caption = fitCaption(product);
  const keyboard = kb.productCardKeyboard(product);
  const photo = await telegramPhotoInput(product.image_url);
  if (photo) {
    try {
      return await ctx.replyWithPhoto(photo, { caption, parse_mode: 'HTML', ...keyboard });
    } catch (err) {
      logger.warn("Mahsulot rasmini yuborib bo'lmadi:", err.message);
    }
  }
  return ctx.replyWithHTML(caption, keyboard);
}

async function updateProductCard(ctx, product) {
  const caption = fitCaption(product);
  const extra = { parse_mode: 'HTML', ...kb.productCardKeyboard(product) };
  const message = ctx.callbackQuery?.message;
  try {
    if (message && 'photo' in message) await ctx.editMessageCaption(caption, extra);
    else await ctx.editMessageText(caption, extra);
  } catch (err) {
    if (!/not modified/i.test(err.description || err.message)) await sendProductCard(ctx, product);
  }
}

// ---------- Yangi mahsulot qo'shish ----------
const ADD_STEPS = ['photo', 'name', 'category', 'price', 'old_price', 'specs', 'description'];

const STEP_PROMPTS = {
  photo: '1/7. 🖼 Mahsulot rasmini yuboring (yoki /skip)',
  name: '2/7. ✏️ Mahsulot nomini yozing.\nMasalan: <i>iPhone 15 Pro 256GB Natural Titanium</i>',
  category:
    '3/7. 🗂 Kategoriyani tanlang yoki yangisini yozing.\nMasalan: <i>iPhone</i>, <i>Samsung</i>, <i>Xiaomi</i>, <i>Aksessuarlar</i>',
  price: `4/7. 💰 Narxini yozing (${escapeHtml(config.shop.currency)}).\nMasalan: <i>12500000</i>`,
  old_price:
    "5/7. 🏷 Eski narx — faqat haqiqatda avval shu narxda sotilgan bo'lsa (katalogda ustidan chiziladi). Yo'q bo'lsa /skip",
  specs:
    "6/7. 📋 Xususiyatlar: har birini yangi qatorda yozing (yoki /skip).\nMasalan:\n<i>256 GB xotira\n6.1\" OLED ekran\nBatareya 3274 mAh</i>",
  description: '7/7. 📝 Qisqa tavsif (yoki /skip)',
};

async function startAddProduct(ctx) {
  setSession(ctx.from.id, { type: 'add_product', step: 'photo', data: {} });
  await ctx.replyWithHTML(`➕ <b>Yangi mahsulot</b>\nBekor qilish: /cancel\n\n${STEP_PROMPTS.photo}`);
}

async function askStep(ctx, session) {
  if (session.step === 'category') {
    const categories = await Product.categories();
    session.data.categoryOptions = categories;
    setSession(ctx.from.id, session);
    await ctx.replyWithHTML(STEP_PROMPTS.category, categories.length ? kb.categoryKeyboard(categories) : {});
    return;
  }
  await ctx.replyWithHTML(STEP_PROMPTS[session.step]);
}

function advance(session) {
  const index = ADD_STEPS.indexOf(session.step);
  session.step = ADD_STEPS[index + 1] || 'confirm';
}

async function showAddPreview(ctx, session) {
  const { data } = session;
  const caption = `${fitCaption(data)}\n\n<b>Saqlaymizmi?</b>`;
  const keyboard = kb.addConfirmKeyboard();
  const photo = await telegramPhotoInput(data.image_url);
  if (photo) {
    try {
      await ctx.replyWithPhoto(photo, { caption, parse_mode: 'HTML', ...keyboard });
      return;
    } catch (err) {
      logger.warn("Ko'rib chiqish rasmini yuborib bo'lmadi:", err.message);
    }
  }
  await ctx.replyWithHTML(caption, keyboard);
}

async function handleAddProduct(ctx, session) {
  const message = ctx.message;
  const text = message.text?.trim();
  const skip = text === '/skip';
  const { data } = session;

  switch (session.step) {
    case 'photo': {
      const fileId = photoFileId(message);
      if (fileId) {
        await ctx.reply('⏳ Rasm saqlanmoqda...');
        data.image_url = await saveTelegramPhoto(fileId, 'products');
      } else if (!skip) {
        return ctx.reply('Rasm yuboring yoki /skip');
      }
      break;
    }
    case 'name':
      if (!text || skip || text.length < 2) return ctx.reply('Mahsulot nomini yozing (kamida 2 belgi).');
      data.name = cleanText(text, 120);
      break;
    case 'category':
      if (!text || skip) return ctx.reply('Kategoriyani yozing yoki tugmani bosing.');
      data.category = cleanText(text, 40);
      break;
    case 'price': {
      const price = parseAmount(text);
      if (!price) return ctx.reply('Narxni raqamda yozing, masalan: 12500000');
      data.price = price;
      break;
    }
    case 'old_price':
      if (!skip) {
        const oldPrice = parseAmount(text);
        if (!oldPrice || oldPrice <= data.price) {
          return ctx.reply(`Eski narx joriy narxdan (${formatPrice(data.price)}) katta bo'lishi kerak. Yo'q bo'lsa /skip`);
        }
        data.old_price = oldPrice;
      }
      break;
    case 'specs':
      if (!text) return ctx.reply('Xususiyatlarni matn qilib yozing yoki /skip');
      if (!skip) {
        data.specs = text
          .split('\n')
          .map((s) => cleanText(s.replace(/^[•\-*\s]+/, ''), 100))
          .filter(Boolean)
          .slice(0, 12);
      }
      break;
    case 'description':
      if (!text) return ctx.reply('Tavsifni matn qilib yozing yoki /skip');
      if (!skip) data.description = cleanText(message.text, 1000, { multiline: true });
      break;
    default:
      return ctx.reply('«Saqlash» yoki «Bekor qilish» tugmasini bosing.');
  }

  advance(session);
  setSession(ctx.from.id, session);
  if (session.step === 'confirm') return showAddPreview(ctx, session);
  return askStep(ctx, session);
}

async function onAddAction(ctx) {
  const [, action, arg] = ctx.match;
  await ctx.answerCbQuery().catch(() => {});
  const session = getSession(ctx.from.id);
  if (!session || session.type !== 'add_product') {
    return ctx.reply('Bu amal eskirgan. Yangidan boshlash: /add');
  }

  if (action === 'cat') {
    const category = session.data.categoryOptions?.[Number(arg)];
    if (session.step !== 'category' || !category) return undefined;
    session.data.category = category;
    advance(session);
    setSession(ctx.from.id, session);
    await ctx.replyWithHTML(`🗂 Kategoriya: <b>${escapeHtml(category)}</b>`);
    return askStep(ctx, session);
  }

  await ctx.editMessageReplyMarkup(undefined).catch(() => {});

  if (action === 'cancel') {
    clearSession(ctx.from.id);
    return ctx.reply('❌ Bekor qilindi.');
  }

  if (action === 'save' && session.step === 'confirm') {
    const { categoryOptions, ...data } = session.data;
    const product = await Product.create(data);
    clearSession(ctx.from.id);
    await ctx.replyWithHTML(`✅ Saqlandi: <b>${escapeHtml(product.name)}</b>\nMahsulot Mini App katalogida ko'rinadi.`);
    return sendProductCard(ctx, product);
  }
  return undefined;
}

// ---------- Mahsulotlar ro'yxati va tahrirlash ----------
async function showProductList(ctx, page = 0, edit = false) {
  const { items, total } = await Product.listPage(PAGE_SIZE, page * PAGE_SIZE);
  if (!total) {
    return ctx.reply("Hozircha mahsulot yo'q. Qo'shish uchun: /add");
  }
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const text = `📦 <b>Mahsulotlar</b> (${total} ta)\nTahrirlash uchun mahsulotni tanlang:`;
  const extra = { parse_mode: 'HTML', ...kb.productListKeyboard(items, page, totalPages) };
  if (edit) {
    try {
      return await ctx.editMessageText(text, extra);
    } catch {
      // Rasmli xabarni matnga aylantirib bo'lmaydi: yangi xabar yuboramiz
    }
  }
  return ctx.reply(text, extra);
}

async function listProducts(ctx) {
  return showProductList(ctx, 0, false);
}

async function onProductAction(ctx) {
  const [, action, arg] = ctx.match;
  const id = Number(arg);

  if (action === 'list') {
    await ctx.answerCbQuery().catch(() => {});
    return showProductList(ctx, Number(arg) || 0, true);
  }
  if (action === 'add') {
    await ctx.answerCbQuery().catch(() => {});
    return startAddProduct(ctx);
  }

  const product = id ? await Product.findById(id) : null;
  if (!product || !product.is_active) return ctx.answerCbQuery('Mahsulot topilmadi').catch(() => {});

  switch (action) {
    case 'view':
      await ctx.answerCbQuery().catch(() => {});
      return sendProductCard(ctx, product);
    case 'back':
      await ctx.answerCbQuery().catch(() => {});
      return updateProductCard(ctx, product);
    case 'price':
      await ctx.answerCbQuery().catch(() => {});
      setSession(ctx.from.id, { type: 'edit_price', productId: id });
      return ctx.replyWithHTML(
        `💰 <b>${escapeHtml(product.name)}</b>\nHozirgi narx: ${formatPrice(product.price)}\n\nYangi narxni yozing (bekor qilish: /cancel):`
      );
    case 'old':
      await ctx.answerCbQuery().catch(() => {});
      setSession(ctx.from.id, { type: 'edit_old_price', productId: id });
      return ctx.replyWithHTML(
        `🏷 <b>${escapeHtml(product.name)}</b>\nEski narx: ${product.old_price ? formatPrice(product.old_price) : "yo'q"}\n\nYangi eski narxni yozing yoki olib tashlash uchun <b>0</b> yuboring:`
      );
    case 'photo':
      await ctx.answerCbQuery().catch(() => {});
      setSession(ctx.from.id, { type: 'edit_photo', productId: id });
      return ctx.replyWithHTML(`🖼 <b>${escapeHtml(product.name)}</b>\nYangi rasmni yuboring (bekor qilish: /cancel):`);
    case 'stock': {
      const updated = await Product.update(id, { in_stock: !product.in_stock });
      await ctx.answerCbQuery(updated.in_stock ? 'Mavjud deb belgilandi' : 'Tugagan deb belgilandi').catch(() => {});
      return updateProductCard(ctx, updated);
    }
    case 'del':
      await ctx.answerCbQuery().catch(() => {});
      return ctx.editMessageReplyMarkup(kb.confirmDeleteKeyboard(id).reply_markup).catch(() => {});
    case 'delok': {
      await Product.update(id, { is_active: false });
      await ctx.answerCbQuery("O'chirildi").catch(() => {});
      const text = `🗑 O'chirildi: <b>${escapeHtml(product.name)}</b>`;
      const message = ctx.callbackQuery?.message;
      const extra = { parse_mode: 'HTML' };
      if (message && 'photo' in message) return ctx.editMessageCaption(text, extra).catch(() => {});
      return ctx.editMessageText(text, extra).catch(() => {});
    }
    default:
      return ctx.answerCbQuery().catch(() => {});
  }
}

async function handleProductEdit(ctx, session) {
  const message = ctx.message;
  const text = message.text?.trim();
  const product = await Product.findById(session.productId);
  if (!product || !product.is_active) {
    clearSession(ctx.from.id);
    return ctx.reply('Mahsulot topilmadi.');
  }

  let updated;
  if (session.type === 'edit_price') {
    const price = parseAmount(text);
    if (!price) return ctx.reply('Narxni raqamda yozing, masalan: 12500000');
    const fields = { price };
    // Eski narx yangi narxdan kichik bo'lib qolsa, soxta chegirma ko'rinmasin
    if (product.old_price && product.old_price <= price) fields.old_price = null;
    updated = await Product.update(product.id, fields);
    await ctx.reply(
      fields.old_price === null
        ? "✅ Narx yangilandi. Eski narx yangi narxdan katta emas edi, shuning uchun olib tashlandi."
        : '✅ Narx yangilandi.'
    );
  } else if (session.type === 'edit_old_price') {
    const value = parseAmount(text);
    if (value === null) return ctx.reply('Raqam yozing yoki olib tashlash uchun 0 yuboring.');
    if (value !== 0 && value <= product.price) {
      return ctx.reply(`Eski narx joriy narxdan (${formatPrice(product.price)}) katta bo'lishi kerak.`);
    }
    updated = await Product.update(product.id, { old_price: value === 0 ? null : value });
    await ctx.reply(value === 0 ? '✅ Eski narx olib tashlandi.' : '✅ Eski narx yangilandi.');
  } else if (session.type === 'edit_photo') {
    const fileId = photoFileId(message);
    if (!fileId) return ctx.reply('Rasm yuboring yoki /cancel');
    await ctx.reply('⏳ Rasm saqlanmoqda...');
    updated = await Product.update(product.id, { image_url: await saveTelegramPhoto(fileId, 'products') });
    await ctx.reply('✅ Rasm yangilandi.');
  }

  clearSession(ctx.from.id);
  return sendProductCard(ctx, updated);
}

// ---------- Storislar ----------
async function startAddStory(ctx) {
  setSession(ctx.from.id, { type: 'add_story', step: 'photo', data: {} });
  await ctx.replyWithHTML(
    "📸 <b>Yangi storis</b>\nRasm yuboring (vertikal, 9:16 tavsiya etiladi). Masalan: yangi kelgan model, do'kon surati yoki mijoz sharhi.\nBekor qilish: /cancel"
  );
}

async function handleAddStory(ctx, session) {
  const message = ctx.message;
  if (session.step === 'photo') {
    const fileId = photoFileId(message);
    if (!fileId) return ctx.reply('Rasm yuboring yoki /cancel');
    await ctx.reply('⏳ Rasm saqlanmoqda...');
    session.data.image_url = await saveTelegramPhoto(fileId, 'stories');
    session.step = 'title';
    setSession(ctx.from.id, session);
    return ctx.replyWithHTML('✏️ Storis sarlavhasini yozing (qisqa, masalan: <i>Yangi kelganlar</i>):');
  }
  const title = cleanText(message.text, 30);
  if (title.length < 2) return ctx.reply('Sarlavha yozing (2–30 belgi).');
  await Story.create({ title, image_url: session.data.image_url });
  clearSession(ctx.from.id);
  return ctx.replyWithHTML(`✅ Storis qo'shildi: <b>${escapeHtml(title)}</b>\nRo'yxat: /stories`);
}

async function showStories(ctx, edit = false) {
  const stories = await Story.listActive(20);
  const text = stories.length
    ? `📸 <b>Storislar</b> (${stories.length} ta)\nO'chirish uchun bosing:`
    : "📸 Storislar yo'q. Qo'shish: /story";
  const extra = { parse_mode: 'HTML', ...kb.storiesKeyboard(stories) };
  if (edit) {
    try {
      return await ctx.editMessageText(text, extra);
    } catch {
      // davom etamiz
    }
  }
  return ctx.reply(text, extra);
}

async function listStories(ctx) {
  return showStories(ctx, false);
}

async function onStoryAction(ctx) {
  const [, action, arg] = ctx.match;
  if (action === 'add') {
    await ctx.answerCbQuery().catch(() => {});
    return startAddStory(ctx);
  }
  await Story.deactivate(Number(arg));
  await ctx.answerCbQuery("Storis o'chirildi").catch(() => {});
  return showStories(ctx, true);
}

// ---------- Buyurtmalar ----------
async function listOrders(ctx) {
  const orders = await Order.listRecent(10);
  if (!orders.length) return ctx.reply("Hozircha buyurtmalar yo'q.");
  const text = ['🧾 <b>Oxirgi buyurtmalar</b>', '', ...orders.map((o) => escapeHtml(shortOrderLine(o)))].join('\n');
  return ctx.replyWithHTML(text, kb.ordersListKeyboard(orders));
}

async function onOrderView(ctx) {
  const order = await Order.findById(Number(ctx.match[1]));
  await ctx.answerCbQuery().catch(() => {});
  if (!order) return ctx.reply('Buyurtma topilmadi.');
  return ctx.replyWithHTML(adminOrderText(order), {
    link_preview_options: { is_disabled: true },
    ...kb.orderAdminKeyboard(order),
  });
}

/** Ruxsat etilgan holat o'tishlari. */
const TRANSITIONS = {
  new: ['accepted', 'cancelled'],
  accepted: ['shipping', 'done', 'cancelled'],
  shipping: ['done', 'cancelled'],
  done: [],
  cancelled: [],
};

/**
 * Buyurtma holatini o'zgartiradi (bot tugmasi ham, Mini App admin paneli ham shuni ishlatadi):
 * bazani yangilaydi, admin chatidagi asl xatni tahrirlaydi va mijozga xabar yuboradi.
 */
async function changeOrderStatus(orderId, status, byLabel) {
  const order = await Order.findById(orderId);
  if (!order) return { error: 'Buyurtma topilmadi', code: 404 };
  if (order.status === status) return { error: 'Holat allaqachon shunday', code: 409 };
  if (!(TRANSITIONS[order.status] || []).includes(status)) {
    return { error: "Bu buyurtma yopilgan yoki holatni bunday o'zgartirib bo'lmaydi", code: 409 };
  }

  const updated = await Order.updateStatus(order.id, status);
  const text = `${adminOrderText(updated)}\n👨‍💼 ${escapeHtml(byLabel)}`;
  const extra = { parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...kb.orderAdminKeyboard(updated) };

  if (updated.admin_message_id) {
    withRetry(() =>
      bot.telegram.editMessageText(updated.admin_chat_id, updated.admin_message_id, undefined, text, extra)
    ).catch((err) => {
      if (!/not modified/i.test(err.description || err.message)) {
        logger.warn(`#${updated.id} admin xatini yangilab bo'lmadi:`, err.message);
      }
    });
  }

  const customerText = customerStatusText(updated);
  if (customerText) {
    withRetry(() => bot.telegram.sendMessage(updated.telegram_id, customerText, { parse_mode: 'HTML' })).catch(
      (err) => logger.warn(`#${updated.id} mijozga holat yuborilmadi:`, err.message)
    );
  }
  return { order: updated, text, extra };
}

async function onOrderStatus(ctx) {
  const [, status, idStr] = ctx.match;
  const by = ctx.from.username ? `@${ctx.from.username}` : ctx.from.first_name;
  const result = await changeOrderStatus(Number(idStr), status, by);
  if (result.error) return ctx.answerCbQuery(result.error).catch(() => {});

  const { order, text, extra } = result;
  await ctx.answerCbQuery(`Holat: ${statusLabel(order.status, order.delivery_type)}`).catch(() => {});

  // /orders orqali ochilgan nusxa bo'lsa, uni ham yangilaymiz (asl xat yuqorida yangilandi)
  const current = ctx.callbackQuery?.message;
  const isStoredMessage = order.admin_chat_id === current?.chat?.id && order.admin_message_id === current?.message_id;
  if (!isStoredMessage) {
    await ctx.editMessageText(text, extra).catch((err) => logger.warn("Buyurtma xatini yangilab bo'lmadi:", err.message));
  }
  return undefined;
}

// ---------- Matnli xabarlarni suhbat holatiga yo'naltirish ----------
async function handleSessionMessage(ctx, next) {
  if (!ctx.from || ctx.chat?.type !== 'private' || !isAdmin(ctx)) return next();
  const session = getSession(ctx.from.id);
  if (!session) return next();

  switch (session.type) {
    case 'add_product':
      return handleAddProduct(ctx, session);
    case 'edit_price':
    case 'edit_old_price':
    case 'edit_photo':
      return handleProductEdit(ctx, session);
    case 'add_story':
      return handleAddStory(ctx, session);
    default:
      clearSession(ctx.from.id);
      return next();
  }
}

module.exports = {
  help,
  cancel,
  startAddProduct,
  onAddAction,
  listProducts,
  onProductAction,
  startAddStory,
  listStories,
  onStoryAction,
  listOrders,
  onOrderView,
  onOrderStatus,
  changeOrderStatus,
  handleSessionMessage,
};
