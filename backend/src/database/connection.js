const { Pool, types } = require('pg');
const config = require('../config/default');
const logger = require('../utils/logger');

// BIGINT (narxlar, Telegram ID) JavaScript number sifatida qaytsin
types.setTypeParser(20, (value) => (value === null ? null : Number(value)));

const pool = new Pool({
  connectionString: config.databaseUrl,
  // Vercel'da har bir funksiya nusxasi o'z pool'iga ega: ulanishlar sonini kichik tutamiz
  max: process.env.VERCEL ? 3 : 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 15_000,
});

pool.on('error', (err) => logger.error('PostgreSQL pool xatosi:', err));

function query(text, params) {
  return pool.query(text, params);
}

async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  telegram_id   BIGINT UNIQUE NOT NULL,
  first_name    TEXT,
  last_name     TEXT,
  username      TEXT,
  language_code TEXT,
  photo_url     TEXT,
  phone         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL DEFAULT 'Boshqa',
  price       BIGINT NOT NULL CHECK (price > 0),
  old_price   BIGINT CHECK (old_price IS NULL OR old_price > 0),
  image_url   TEXT,
  specs       JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT,
  in_stock    BOOLEAN NOT NULL DEFAULT TRUE,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_active_idx ON products (is_active, created_at DESC);

CREATE TABLE IF NOT EXISTS stories (
  id         SERIAL PRIMARY KEY,
  title      TEXT NOT NULL,
  image_url  TEXT,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id               SERIAL PRIMARY KEY,
  user_id          INTEGER NOT NULL REFERENCES users(id),
  status           TEXT NOT NULL DEFAULT 'new'
                   CHECK (status IN ('new', 'accepted', 'shipping', 'done', 'cancelled')),
  customer_name    TEXT NOT NULL,
  phone            TEXT NOT NULL,
  delivery_type    TEXT NOT NULL CHECK (delivery_type IN ('delivery', 'pickup')),
  address          TEXT,
  comment          TEXT,
  bump_title       TEXT,
  bump_price       BIGINT NOT NULL DEFAULT 0,
  subtotal         BIGINT NOT NULL,
  total            BIGINT NOT NULL,
  admin_chat_id    BIGINT,
  admin_message_id BIGINT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id         SERIAL PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  name       TEXT NOT NULL,
  price      BIGINT NOT NULL,
  qty        INTEGER NOT NULL CHECK (qty > 0)
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);

-- Admin botda bosqichma-bosqich kiritayotgan ma'lumot (serverless uchun bazada)
CREATE TABLE IF NOT EXISTS bot_sessions (
  user_id    BIGINT PRIMARY KEY,
  data       JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mini App admin panelidan yuklangan rasmlar (Cloudinary sozlanmagan bo'lsa)
CREATE TABLE IF NOT EXISTS media (
  id         SERIAL PRIMARY KEY,
  mime       TEXT NOT NULL,
  data       BYTEA NOT NULL,
  size       INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

async function migrate() {
  await pool.query(SCHEMA);
  logger.info("Ma'lumotlar bazasi jadvallari tayyor");
}

async function close() {
  await pool.end();
}

module.exports = { pool, query, withTransaction, migrate, close };
