const { Markup } = require('telegraf');
const { formatPrice } = require('./format');

/** /start va boshqa xabarlar ostidagi do'kon tugmalari. */
function shopKeyboard(webAppUrl, supportUsername) {
  const rows = [];
  if (webAppUrl && webAppUrl.startsWith('https://')) {
    rows.push([Markup.button.webApp("🛍 Do'konni ochish", webAppUrl)]);
  }
  if (supportUsername) {
    rows.push([Markup.button.url("💬 Menejer bilan bog'lanish", `https://t.me/${supportUsername}`)]);
  }
  return rows.length ? Markup.inlineKeyboard(rows) : {};
}

/** Admin chatidagi buyurtma xati ostidagi holat tugmalari. */
function orderAdminKeyboard(order) {
  const id = order.id;
  const shipLabel = order.delivery_type === 'pickup' ? '📦 Tayyor' : "🚚 Yo'lda";
  const rows = [];
  switch (order.status) {
    case 'new':
      rows.push([
        Markup.button.callback('✅ Qabul qilish', `o:accepted:${id}`),
        Markup.button.callback('❌ Bekor qilish', `o:cancelled:${id}`),
      ]);
      break;
    case 'accepted':
      rows.push([
        Markup.button.callback(shipLabel, `o:shipping:${id}`),
        Markup.button.callback('✔️ Yakunlandi', `o:done:${id}`),
      ]);
      rows.push([Markup.button.callback('❌ Bekor qilish', `o:cancelled:${id}`)]);
      break;
    case 'shipping':
      rows.push([
        Markup.button.callback('✔️ Yakunlandi', `o:done:${id}`),
        Markup.button.callback('❌ Bekor qilish', `o:cancelled:${id}`),
      ]);
      break;
    default:
      break;
  }
  if (order.tg_username) {
    rows.push([Markup.button.url('💬 Mijozga yozish', `https://t.me/${order.tg_username}`)]);
  }
  return Markup.inlineKeyboard(rows);
}

function productListKeyboard(products, page, totalPages) {
  const rows = products.map((p) => [
    Markup.button.callback(
      `${p.in_stock ? '' : '⛔ '}${p.name} — ${formatPrice(p.price)}`.slice(0, 60),
      `p:view:${p.id}`
    ),
  ]);
  const nav = [];
  if (page > 0) nav.push(Markup.button.callback('◀️', `p:list:${page - 1}`));
  if (totalPages > 1) nav.push(Markup.button.callback(`${page + 1}/${totalPages}`, 'noop'));
  if (page < totalPages - 1) nav.push(Markup.button.callback('▶️', `p:list:${page + 1}`));
  if (nav.length) rows.push(nav);
  rows.push([Markup.button.callback("➕ Yangi mahsulot qo'shish", 'p:add')]);
  return Markup.inlineKeyboard(rows);
}

function productCardKeyboard(p) {
  return Markup.inlineKeyboard([
    [Markup.button.callback('💰 Narx', `p:price:${p.id}`), Markup.button.callback('🏷 Eski narx', `p:old:${p.id}`)],
    [
      Markup.button.callback('🖼 Rasm', `p:photo:${p.id}`),
      Markup.button.callback(p.in_stock ? '📦 Mavjud ✅' : '📦 Tugagan ⛔', `p:stock:${p.id}`),
    ],
    [Markup.button.callback("🗑 O'chirish", `p:del:${p.id}`), Markup.button.callback("⬅️ Ro'yxat", 'p:list:0')],
  ]);
}

function confirmDeleteKeyboard(id) {
  return Markup.inlineKeyboard([
    [Markup.button.callback("Ha, o'chirish", `p:delok:${id}`), Markup.button.callback("Yo'q", `p:view:${id}`)],
  ]);
}

function categoryKeyboard(categories) {
  const buttons = categories.map((c, i) => Markup.button.callback(c.slice(0, 30), `add:cat:${i}`));
  const rows = [];
  for (let i = 0; i < buttons.length; i += 2) rows.push(buttons.slice(i, i + 2));
  return Markup.inlineKeyboard(rows);
}

function addConfirmKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback('✅ Saqlash', 'add:save'), Markup.button.callback('❌ Bekor qilish', 'add:cancel')],
  ]);
}

function storiesKeyboard(stories) {
  const rows = stories.map((s) => [Markup.button.callback(`🗑 ${s.title}`.slice(0, 60), `s:del:${s.id}`)]);
  rows.push([Markup.button.callback("➕ Yangi storis qo'shish", 's:add')]);
  return Markup.inlineKeyboard(rows);
}

function ordersListKeyboard(orders) {
  return Markup.inlineKeyboard(
    orders.map((o) => [Markup.button.callback(`#${o.id} · ${o.customer_name}`.slice(0, 60), `ov:${o.id}`)])
  );
}

module.exports = {
  shopKeyboard,
  orderAdminKeyboard,
  productListKeyboard,
  productCardKeyboard,
  confirmDeleteKeyboard,
  categoryKeyboard,
  addConfirmKeyboard,
  storiesKeyboard,
  ordersListKeyboard,
};
