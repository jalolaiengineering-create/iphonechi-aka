/**
 * Ko'rib chiqish uchun NAMUNA ma'lumotlar.
 *   npm run seed        — namuna mahsulot va storislarni qo'shadi
 *   npm run seed:clear  — ularni o'chiradi
 * Narxlar haqiqiy emas: ishga tushirishdan oldin o'chiring va bot orqali (/add) haqiqiy mahsulotlarni kiriting.
 */
const { migrate, query, close } = require('./connection');
const Product = require('../models/Product');
const Story = require('../models/Story');

const NOTE = "[NAMUNA] Bu namuna mahsulot. Haqiqiy narx va ma'lumotlarni bot orqali kiriting.";

const DEMO_PRODUCTS = [
  { name: 'iPhone 16 Pro 256GB', category: 'iPhone', price: 15900000, specs: ['256 GB xotira', 'Namuna xususiyat'] },
  { name: 'iPhone 16 128GB', category: 'iPhone', price: 11900000, specs: ['128 GB xotira', 'Namuna xususiyat'] },
  { name: 'iPhone 15 128GB', category: 'iPhone', price: 9900000, specs: ['128 GB xotira', 'Namuna xususiyat'] },
  { name: 'Samsung Galaxy S25 Ultra 256GB', category: 'Samsung', price: 14500000, specs: ['256 GB xotira', 'Namuna xususiyat'] },
  { name: 'Samsung Galaxy A56 128GB', category: 'Samsung', price: 4900000, specs: ['128 GB xotira', 'Namuna xususiyat'] },
  { name: 'Xiaomi Redmi Note 14 Pro 256GB', category: 'Xiaomi', price: 3900000, specs: ['256 GB xotira', 'Namuna xususiyat'] },
  { name: 'AirPods Pro 2', category: 'Aksessuarlar', price: 2900000, specs: ['Namuna xususiyat'], in_stock: false },
];

const DEMO_STORIES = ['Yangi kelganlar', 'Qanday buyurtma beriladi'];

async function clear() {
  const products = await query('DELETE FROM products WHERE is_demo RETURNING id');
  const stories = await query('DELETE FROM stories WHERE is_demo RETURNING id');
  console.log(`O'chirildi: ${products.rowCount} ta namuna mahsulot, ${stories.rowCount} ta namuna storis`);
}

async function seed() {
  const { rows } = await query('SELECT count(*)::int AS n FROM products WHERE is_demo');
  if (rows[0].n > 0) {
    console.log("Namuna ma'lumotlar allaqachon bor. Qayta yaratish uchun avval: npm run seed:clear");
    return;
  }
  for (const p of DEMO_PRODUCTS) await Product.create({ ...p, description: NOTE, is_demo: true });
  for (const title of DEMO_STORIES) await Story.create({ title, is_demo: true });
  console.log(`Qo'shildi: ${DEMO_PRODUCTS.length} ta namuna mahsulot, ${DEMO_STORIES.length} ta namuna storis`);
}

async function main() {
  await migrate();
  if (process.argv.includes('--clear')) await clear();
  else await seed();
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => close());
