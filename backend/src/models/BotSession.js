const { query } = require('../database/connection');

/**
 * Admin botda bosqichma-bosqich kiritayotgan ma'lumot (/add, /story ...).
 * Bazada saqlanadi: serverless (Vercel) muhitida xabarlar turli nusxalarga tushishi mumkin.
 * 30 daqiqadan eski holat hisobga olinmaydi.
 */
async function get(userId) {
  const { rows } = await query(
    `SELECT data FROM bot_sessions WHERE user_id = $1 AND updated_at > now() - interval '30 minutes'`,
    [userId]
  );
  return rows[0]?.data || null;
}

async function set(userId, data) {
  await query(
    `INSERT INTO bot_sessions (user_id, data, updated_at) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [userId, JSON.stringify(data)]
  );
}

async function clear(userId) {
  const result = await query('DELETE FROM bot_sessions WHERE user_id = $1', [userId]);
  return result.rowCount > 0;
}

module.exports = { get, set, clear };
