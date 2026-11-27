const { query } = require('../database/connection');

/** Telegram foydalanuvchisini bazaga yozadi yoki yangilaydi. */
async function upsertFromTelegram(tgUser) {
  const { rows } = await query(
    `INSERT INTO users (telegram_id, first_name, last_name, username, language_code, photo_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (telegram_id) DO UPDATE SET
       first_name    = EXCLUDED.first_name,
       last_name     = EXCLUDED.last_name,
       username      = EXCLUDED.username,
       language_code = EXCLUDED.language_code,
       photo_url     = COALESCE(EXCLUDED.photo_url, users.photo_url),
       last_seen_at  = now()
     RETURNING *`,
    [
      tgUser.id,
      tgUser.first_name || null,
      tgUser.last_name || null,
      tgUser.username || null,
      tgUser.language_code || null,
      tgUser.photo_url || null,
    ]
  );
  return rows[0];
}

async function findByTelegramId(telegramId) {
  const { rows } = await query('SELECT * FROM users WHERE telegram_id = $1', [telegramId]);
  return rows[0] || null;
}

async function setPhone(userId, phone) {
  await query('UPDATE users SET phone = $2 WHERE id = $1', [userId, phone]);
}

function toPublic(user) {
  return {
    id: user.id,
    telegramId: user.telegram_id,
    firstName: user.first_name,
    lastName: user.last_name,
    username: user.username,
    phone: user.phone,
  };
}

module.exports = { upsertFromTelegram, findByTelegramId, setPhone, toPublic };
