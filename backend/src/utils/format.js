const config = require('../config/default');

/** 12500000 -> "12 500 000 so'm" */
function formatPrice(amount, currency = config.shop.currency) {
  const n = Math.round(Number(amount) || 0);
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${currency}`;
}

function escapeHtml(value = '') {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Asia/Tashkent',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatDate(value) {
  return dateFormatter.format(new Date(value)).replace(',', '');
}

/** "12 500 000", "12.500.000 so'm" -> 12500000 */
function parseAmount(text) {
  const digits = String(text ?? '').replace(/\D/g, '');
  if (!digits) return null;
  const n = Number(digits);
  return Number.isSafeInteger(n) ? n : null;
}

/** Boshqaruv belgilarini olib tashlaydi, uzunlikni cheklaydi. */
function cleanText(value, maxLength, { multiline = false } = {}) {
  let text = String(value ?? '');
  text = multiline
    ? text.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    : text.replace(/[\u0000-\u001f\u007f]/g, ' ');
  return text.trim().slice(0, maxLength);
}

function httpError(status, message, details) {
  const err = new Error(message);
  err.status = status;
  err.expose = true; // xabar foydalanuvchiga ko'rsatilishi mumkin
  if (details) err.details = details;
  return err;
}

module.exports = { formatPrice, escapeHtml, formatDate, parseAmount, cleanText, httpError };
