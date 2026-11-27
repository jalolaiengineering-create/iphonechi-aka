const { query } = require('../database/connection');

async function create({ data, mime }) {
  const { rows } = await query('INSERT INTO media (mime, data, size) VALUES ($1, $2, $3) RETURNING id, mime, size', [
    mime,
    data,
    data.length,
  ]);
  return rows[0];
}

async function findById(id) {
  const { rows } = await query('SELECT id, mime, data FROM media WHERE id = $1', [id]);
  return rows[0] || null;
}

module.exports = { create, findById };
