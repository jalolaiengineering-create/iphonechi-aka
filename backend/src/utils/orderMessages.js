const { escapeHtml, formatPrice, formatDate } = require('./format');

const STATUS_META = {
  new: { label: '🆕 Yangi' },
  accepted: {
    label: '✅ Qabul qilindi',
    customer: "Buyurtmangiz qabul qilindi. Menejer tez orada siz bilan bog'lanadi.",
  },
  shipping: {
    label: '🚚 Yetkazilmoqda',
    pickupLabel: '📦 Olib ketishga tayyor',
    customer: "Buyurtmangiz yo'lda. Kuryer yetib borganda qo'ng'iroq qiladi.",
    pickupCustomer: "Buyurtmangiz tayyor: do'kondan olib ketishingiz mumkin.",
  },
  done: { label: '✔️ Yakunlandi', customer: 'Buyurtma yakunlandi. Xaridingiz uchun rahmat!' },
  cancelled: {
    label: '❌ Bekor qilindi',
    customer: "Buyurtmangiz bekor qilindi. Savollar bo'lsa, menejerga yozing.",
  },
};

const DELIVERY_LABEL = {
  delivery: '🚚 Yetkazib berish',
  pickup: "🏬 Do'kondan olib ketish",
};

function statusLabel(status, deliveryType) {
  const meta = STATUS_META[status] || { label: status };
  return deliveryType === 'pickup' && meta.pickupLabel ? meta.pickupLabel : meta.label;
}

function itemsBlock(order) {
  const lines = order.items.map(
    (item, i) =>
      `${i + 1}. ${escapeHtml(item.name)} × ${item.qty} — ${formatPrice(item.price * item.qty)}`
  );
  if (order.bump_title) {
    lines.push(`➕ ${escapeHtml(order.bump_title)} — ${formatPrice(order.bump_price)}`);
  }
  return lines.join('\n');
}

/** Admin chatiga boradigan to'liq buyurtma xati. */
function adminOrderText(order) {
  const customerLink = order.tg_username
    ? `@${escapeHtml(order.tg_username)}`
    : `<a href="tg://user?id=${order.telegram_id}">profil</a>`;

  const parts = [
    `🛍 <b>Buyurtma #${order.id}</b>`,
    '',
    `👤 <b>Ism:</b> ${escapeHtml(order.customer_name)}`,
    `📞 <b>Telefon:</b> ${escapeHtml(order.phone)}`,
    `💬 <b>Telegram:</b> ${customerLink}`,
    `${DELIVERY_LABEL[order.delivery_type] || order.delivery_type}`,
  ];
  if (order.address) parts.push(`📍 <b>Manzil:</b> ${escapeHtml(order.address)}`);
  if (order.comment) parts.push(`📝 <b>Izoh:</b> ${escapeHtml(order.comment)}`);
  parts.push(
    '',
    '<b>Mahsulotlar:</b>',
    itemsBlock(order),
    '',
    `💰 <b>Jami: ${formatPrice(order.total)}</b>`,
    `🕒 ${formatDate(order.created_at)}`,
    `Holat: <b>${statusLabel(order.status, order.delivery_type)}</b>`
  );
  return parts.join('\n');
}

/** Mijozga buyurtma qabul qilingani haqida xat. */
function customerCreatedText(order) {
  return [
    `✅ <b>Buyurtmangiz #${order.id} qabul qilindi!</b>`,
    '',
    itemsBlock(order),
    '',
    `💰 Jami: <b>${formatPrice(order.total)}</b>`,
    `${DELIVERY_LABEL[order.delivery_type]}`,
    '',
    "Menejerimiz tez orada siz bilan bog'lanib, buyurtmani tasdiqlaydi.",
  ].join('\n');
}

function customerStatusText(order) {
  const meta = STATUS_META[order.status];
  if (!meta || !meta.customer) return null;
  const message =
    order.delivery_type === 'pickup' && meta.pickupCustomer ? meta.pickupCustomer : meta.customer;
  return `📦 <b>Buyurtma #${order.id}</b>\nHolat: <b>${statusLabel(order.status, order.delivery_type)}</b>\n\n${message}`;
}

function shortOrderLine(order) {
  return `#${order.id} · ${formatDate(order.created_at)} · ${formatPrice(order.total)} · ${statusLabel(
    order.status,
    order.delivery_type
  )}`;
}

module.exports = { STATUS_META, statusLabel, adminOrderText, customerCreatedText, customerStatusText, shortOrderLine };
