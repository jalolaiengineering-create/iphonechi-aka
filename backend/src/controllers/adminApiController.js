const Product = require('../models/Product');
const Story = require('../models/Story');
const Order = require('../models/Order');
const { cleanText, httpError } = require('../utils/format');
const { detectImageMime, saveImageBuffer, publicImageUrl } = require('../utils/media');
const { changeOrderStatus } = require('./adminController');

/** Mini App ichidagi admin panel uchun API (barcha so'rovlar adminApi middleware'dan o'tadi). */

const IMAGE_REF_RE = /^(media:\d+|tg:[A-Za-z0-9_-]{10,250}|https:\/\/\S{8,500})$/;

function idParam(req) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) throw httpError(400, "ID noto'g'ri");
  return id;
}

function imageRef(value) {
  if (value === null || value === undefined || value === '') return null;
  const ref = String(value).trim();
  if (!IMAGE_REF_RE.test(ref)) throw httpError(400, "Rasm havolasi noto'g'ri");
  return ref;
}

function amount(value, label, { optional = false } = {}) {
  if (optional && (value === null || value === undefined || value === '' || Number(value) === 0)) return null;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n <= 0) throw httpError(400, `${label}ni to'g'ri kiriting`);
  return n;
}

/** So'rov tanasidan mahsulot maydonlarini o'qiydi; partial=true bo'lsa faqat yuborilganlari. */
function productFields(body, partial) {
  const fields = {};
  const has = (key) => !partial || body[key] !== undefined;

  if (has('name')) {
    const name = cleanText(body.name, 120);
    if (name.length < 2) throw httpError(400, 'Mahsulot nomini kiriting');
    fields.name = name;
  }
  if (has('category')) fields.category = cleanText(body.category, 40) || 'Boshqa';
  if (has('price')) fields.price = amount(body.price, 'Narx');
  if (has('oldPrice')) fields.old_price = amount(body.oldPrice, 'Eski narx', { optional: true });
  if (has('specs')) {
    const specs = Array.isArray(body.specs) ? body.specs : [];
    fields.specs = specs.map((s) => cleanText(s, 100)).filter(Boolean).slice(0, 12);
  }
  if (has('description')) fields.description = cleanText(body.description, 1000, { multiline: true }) || null;
  if (has('inStock')) fields.in_stock = body.inStock === undefined ? true : Boolean(body.inStock);
  if (has('image')) fields.image_url = imageRef(body.image);
  return fields;
}

function checkOldPrice(price, oldPrice) {
  if (oldPrice && oldPrice <= price) {
    throw httpError(400, "Eski narx joriy narxdan katta bo'lishi kerak (yoki bo'sh qoldiring)");
  }
}

// ---------- Mahsulotlar ----------
async function listProducts(req, res) {
  const products = await Product.listActive();
  res.json({ products: products.map(Product.toAdmin) });
}

async function createProduct(req, res) {
  const fields = productFields(req.body || {}, false);
  checkOldPrice(fields.price, fields.old_price);
  const product = await Product.create(fields);
  res.status(201).json({ product: Product.toAdmin(product) });
}

async function updateProduct(req, res) {
  const id = idParam(req);
  const existing = await Product.findById(id);
  if (!existing || !existing.is_active) throw httpError(404, 'Mahsulot topilmadi');
  const fields = productFields(req.body || {}, true);
  checkOldPrice(
    fields.price ?? existing.price,
    fields.old_price !== undefined ? fields.old_price : existing.old_price
  );
  const product = await Product.update(id, fields);
  res.json({ product: Product.toAdmin(product) });
}

async function deleteProduct(req, res) {
  const id = idParam(req);
  const existing = await Product.findById(id);
  if (!existing || !existing.is_active) throw httpError(404, 'Mahsulot topilmadi');
  await Product.update(id, { is_active: false });
  res.json({ ok: true });
}

// ---------- Rasm yuklash ----------
async function uploadMedia(req, res) {
  const buffer = req.body;
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw httpError(400, 'Rasm yuborilmadi');
  const mime = detectImageMime(buffer);
  if (!mime) throw httpError(400, 'Faqat JPG, PNG yoki WebP rasm yuklash mumkin');
  const folder = req.query.folder === 'stories' ? 'stories' : 'products';
  const ref = await saveImageBuffer(buffer, mime, folder);
  res.status(201).json({ ref, url: publicImageUrl(ref) });
}

// ---------- Storislar ----------
async function listStories(req, res) {
  const stories = await Story.listActive(50);
  res.json({ stories: stories.map(Story.toPublic) });
}

async function createStory(req, res) {
  const title = cleanText(req.body?.title, 30);
  if (title.length < 2) throw httpError(400, 'Storis sarlavhasini kiriting (2–30 belgi)');
  const image = imageRef(req.body?.image);
  if (!image) throw httpError(400, 'Storis uchun rasm tanlang');
  const story = await Story.create({ title, image_url: image });
  res.status(201).json({ story: Story.toPublic(story) });
}

async function deleteStory(req, res) {
  await Story.deactivate(idParam(req));
  res.json({ ok: true });
}

// ---------- Buyurtmalar ----------
async function listOrders(req, res) {
  const filter = ['active', 'done', 'all'].includes(req.query.filter) ? req.query.filter : 'active';
  const [orders, counts] = await Promise.all([Order.listForAdmin(filter, 50), Order.countByStatus()]);
  res.json({ orders: orders.map(Order.toAdmin), counts });
}

async function setOrderStatus(req, res) {
  const status = req.body?.status;
  if (!Order.STATUSES.includes(status)) throw httpError(400, "Noto'g'ri holat");
  const by = req.tgUser.username ? `@${req.tgUser.username}` : req.tgUser.first_name || 'Admin';
  const result = await changeOrderStatus(idParam(req), status, `${by} (Mini App)`);
  if (result.error) throw httpError(result.code, result.error);
  res.json({ order: Order.toAdmin(result.order) });
}

module.exports = {
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadMedia,
  listStories,
  createStory,
  deleteStory,
  listOrders,
  setOrderStatus,
};
