const { query } = require('../database/connection');
const { publicImageUrl } = require('../utils/media');

const EDITABLE = ['name', 'category', 'price', 'old_price', 'image_url', 'specs', 'description', 'in_stock', 'is_active'];

async function listActive() {
  const { rows } = await query(
    `SELECT * FROM products WHERE is_active
     ORDER BY in_stock DESC, created_at DESC, id DESC`
  );
  return rows;
}

async function listPage(limit, offset) {
  const { rows } = await query(
    `SELECT * FROM products WHERE is_active ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  const { rows: countRows } = await query('SELECT count(*)::int AS n FROM products WHERE is_active');
  return { items: rows, total: countRows[0].n };
}

async function findById(id) {
  const { rows } = await query('SELECT * FROM products WHERE id = $1', [id]);
  return rows[0] || null;
}

async function findByIds(ids) {
  if (!ids.length) return [];
  const { rows } = await query('SELECT * FROM products WHERE id = ANY($1::int[])', [ids]);
  return rows;
}

async function create(data) {
  const { rows } = await query(
    `INSERT INTO products (name, category, price, old_price, image_url, specs, description, in_stock, is_demo)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9)
     RETURNING *`,
    [
      data.name,
      data.category || 'Boshqa',
      data.price,
      data.old_price || null,
      data.image_url || null,
      JSON.stringify(data.specs || []),
      data.description || null,
      data.in_stock !== false,
      Boolean(data.is_demo),
    ]
  );
  return rows[0];
}

async function update(id, fields) {
  const keys = Object.keys(fields).filter((k) => EDITABLE.includes(k));
  if (!keys.length) return findById(id);
  const sets = keys.map((k, i) => (k === 'specs' ? `${k} = $${i + 2}::jsonb` : `${k} = $${i + 2}`));
  const values = keys.map((k) => (k === 'specs' ? JSON.stringify(fields[k] || []) : fields[k]));
  const { rows } = await query(
    `UPDATE products SET ${sets.join(', ')}, updated_at = now() WHERE id = $1 RETURNING *`,
    [id, ...values]
  );
  return rows[0] || null;
}

async function categories() {
  const { rows } = await query(
    `SELECT category, count(*)::int AS n FROM products WHERE is_active
     GROUP BY category ORDER BY n DESC, category ASC LIMIT 12`
  );
  return rows.map((r) => r.category);
}

function toPublic(p) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    price: p.price,
    oldPrice: p.old_price && p.old_price > p.price ? p.old_price : null,
    image: publicImageUrl(p.image_url),
    specs: Array.isArray(p.specs) ? p.specs : [],
    description: p.description,
    inStock: p.in_stock,
    createdAt: p.created_at,
  };
}

/** Admin panel uchun: bazadagi rasm havolasi va namuna belgisi bilan. */
function toAdmin(p) {
  return { ...toPublic(p), imageRef: p.image_url, isDemo: p.is_demo };
}

module.exports = { listActive, listPage, findById, findByIds, create, update, categories, toPublic, toAdmin };
