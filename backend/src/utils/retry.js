const NETWORK_CODES = new Set(['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'EAI_AGAIN', 'ENOTFOUND', 'EPIPE', 'ESOCKETTIMEDOUT']);

function isNetworkError(err) {
  if (!err) return false;
  if (NETWORK_CODES.has(err.code) || NETWORK_CODES.has(err.errno)) return true;
  return /ECONNRESET|socket hang up|ETIMEDOUT|network/i.test(err.message || '');
}

/**
 * Telegram so'rovini tarmoq xatosi yoki 429 (juda ko'p so'rov) bo'lsa qayta urinadi.
 * Telegram API xatolari (masalan, 403 "bot bloklangan") qayta urinilmaydi.
 */
async function withRetry(fn, { attempts = 3, delayMs = 700 } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      const retryAfter = err?.response?.parameters?.retry_after;
      if (attempt >= attempts || !(isNetworkError(err) || retryAfter)) throw err;
      await new Promise((resolve) => setTimeout(resolve, retryAfter ? retryAfter * 1000 : delayMs * attempt));
    }
  }
}

module.exports = { withRetry, isNetworkError };
