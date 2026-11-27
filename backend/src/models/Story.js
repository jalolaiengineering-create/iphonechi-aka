const { query } = require('../database/connection');
const { publicImageUrl } = require('../utils/media');

async function listActive(limit = 15) {
  const { rows } = await query(
    'SELECT * FROM stories WHERE is_active ORDER BY created_at DESC, id DESC LIMIT $1',
    [limit]
  );
  return rows;
}

async function create({ title, image_url, is_demo = false }) {
  const { rows } = await query(
    'INSERT INTO stories (title, image_url, is_demo) VALUES ($1, $2, $3) RETURNING *',
    [title, image_url || null, is_demo]
  );
  return rows[0];
}

async function deactivate(id) {
  await query('UPDATE stories SET is_active = FALSE WHERE id = $1', [id]);
}

function toPublic(story) {
  return {
    id: story.id,
    title: story.title,
    image: publicImageUrl(story.image_url),
    createdAt: story.created_at,
  };
}

module.exports = { listActive, create, deactivate, toPublic };
