const { query, withTransaction } = require('../database/connection');

const STATUSES = ['new', 'accepted', 'shipping', 'done', 'cancelled'];

const ORDER_SELECT = `
  SELECT o.*, u.telegram_id, u.username AS tg_username
  FROM orders o JOIN users u ON u.id = o.user_id
`;

async function attachItems(orders) {
  if (!orders.length) return orders;
  const { rows } = await query(
    'SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id',
    [orders.map((o) => o.id)]
  );
  const byOrder = new Map();
  for (const item of rows) {
    if (!byOrder.has(item.order_id)) byOrder.set(item.order_id, []);
    byOrder.get(item.order_id).push(item);
  }
  for (const order of orders) order.items = byOrder.get(order.id) || [];
  return orders;
}

/** Buyurtma va uning mahsulotlarini bitta tranzaksiyada yozadi. */
async function create(data) {
  const orderId = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO orders
         (user_id, customer_name, phone, delivery_type, address, comment, bump_title, bump_price, subtotal, total)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [
        data.userId,
        data.customerName,
        data.phone,
        data.deliveryType,
        data.address || null,
        data.comment || null,
        data.bump ? data.bump.title : null,
        data.bump ? data.bump.price : 0,
        data.subtotal,
        data.total,
      ]
    );
    const id = rows[0].id;
    for (const line of data.lines) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES ($1, $2, $3, $4, $5)',
        [id, line.productId, line.name, line.price, line.qty]
      );
    }
    return id;
  });
  return findById(orderId);
}

async function findById(id) {
  const { rows } = await query(`${ORDER_SELECT} WHERE o.id = $1`, [id]);
  if (!rows[0]) return null;
  const [order] = await attachItems(rows);
  return order;
}

async function listByUser(userId, limit = 20) {
  const { rows } = await query(`${ORDER_SELECT} WHERE o.user_id = $1 ORDER BY o.created_at DESC LIMIT $2`, [
    userId,
    limit,
  ]);
  return attachItems(rows);
}

async function listRecent(limit = 10) {
  const { rows } = await query(`${ORDER_SELECT} ORDER BY o.created_at DESC LIMIT $1`, [limit]);
  return attachItems(rows);
}

const ADMIN_FILTERS = {
  active: ['new', 'accepted', 'shipping'],
  done: ['done', 'cancelled'],
  all: STATUSES,
};

async function listForAdmin(filter = 'active', limit = 50) {
  const statuses = ADMIN_FILTERS[filter] || ADMIN_FILTERS.active;
  const { rows } = await query(
    `${ORDER_SELECT} WHERE o.status = ANY($1::text[]) ORDER BY o.created_at DESC LIMIT $2`,
    [statuses, limit]
  );
  return attachItems(rows);
}

async function countByStatus() {
  const { rows } = await query('SELECT status, count(*)::int AS n FROM orders GROUP BY status');
  return Object.fromEntries(STATUSES.map((s) => [s, rows.find((r) => r.status === s)?.n || 0]));
}

async function updateStatus(id, status) {
  if (!STATUSES.includes(status)) throw new Error(`Noma'lum holat: ${status}`);
  await query('UPDATE orders SET status = $2, updated_at = now() WHERE id = $1', [id, status]);
  return findById(id);
}

async function setAdminMessage(id, chatId, messageId) {
  await query('UPDATE orders SET admin_chat_id = $2, admin_message_id = $3 WHERE id = $1', [id, chatId, messageId]);
}

function toPublic(order) {
  return {
    id: order.id,
    status: order.status,
    customerName: order.customer_name,
    phone: order.phone,
    deliveryType: order.delivery_type,
    address: order.address,
    comment: order.comment,
    bump: order.bump_title ? { title: order.bump_title, price: order.bump_price } : null,
    subtotal: order.subtotal,
    total: order.total,
    createdAt: order.created_at,
    items: (order.items || []).map((i) => ({
      productId: i.product_id,
      name: i.name,
      price: i.price,
      qty: i.qty,
    })),
  };
}

function toAdmin(order) {
  return {
    ...toPublic(order),
    customer: { telegramId: order.telegram_id, username: order.tg_username },
  };
}

module.exports = {
  STATUSES,
  create,
  findById,
  listByUser,
  listRecent,
  listForAdmin,
  countByStatus,
  updateStatus,
  setAdminMessage,
  toPublic,
  toAdmin,
};
