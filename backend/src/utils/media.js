const { Readable } = require('stream');
const bot = require('../core/bot');
const config = require('../config/default');
const logger = require('./logger');
const Media = require('../models/Media');

let cloudinary = null;

function getCloudinary() {
  if (!config.cloudinaryUrl) return null;
  if (!cloudinary) {
    // CLOUDINARY_URL muhit o'zgaruvchisidan avtomatik o'qiladi
    cloudinary = require('cloudinary').v2;
  }
  return cloudinary;
}

const TELEGRAM_PREFIX = 'tg:';
const MEDIA_PREFIX = 'media:';
const FILE_ID_RE = /^[A-Za-z0-9_-]{10,250}$/;

async function fetchTelegramFile(fileId) {
  const file = await bot.telegram.getFile(fileId);
  const url = `https://api.telegram.org/file/bot${config.botToken}/${file.file_path}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Telegram faylini yuklab bo'lmadi: ${res.status}`);
  return { res, filePath: file.file_path };
}

function uploadBuffer(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = getCloudinary().uploader.upload_stream(
      { folder: `phone-shop/${folder}`, resource_type: 'image' },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });
}

/**
 * Admin yuborgan rasmni saqlaydi.
 * Cloudinary sozlangan bo'lsa unga yuklaydi (bot tokeni uchinchi tomonga berilmaydi:
 * fayl avval serverga yuklab olinadi). Aks holda Telegram file_id saqlanadi.
 */
async function saveTelegramPhoto(fileId, folder = 'products') {
  if (!getCloudinary()) return `${TELEGRAM_PREFIX}${fileId}`;
  try {
    const { res } = await fetchTelegramFile(fileId);
    const buffer = Buffer.from(await res.arrayBuffer());
    const result = await uploadBuffer(buffer, folder);
    return result.secure_url;
  } catch (err) {
    logger.error("Cloudinary'ga yuklashda xato, Telegram fayli ishlatiladi:", err);
    return `${TELEGRAM_PREFIX}${fileId}`;
  }
}

/** Bazadagi qiymatni frontend uchun manzilga aylantiradi. */
function publicImageUrl(stored) {
  if (!stored) return null;
  if (stored.startsWith(TELEGRAM_PREFIX)) {
    return `/api/images/${encodeURIComponent(stored.slice(TELEGRAM_PREFIX.length))}`;
  }
  if (stored.startsWith(MEDIA_PREFIX)) return `/api/media/${stored.slice(MEDIA_PREFIX.length)}`;
  return stored;
}

/** Bot orqali rasm yuborish uchun: file_id, URL yoki bazadagi rasm fayli. */
async function telegramPhotoInput(stored) {
  if (!stored) return null;
  if (stored.startsWith(TELEGRAM_PREFIX)) return stored.slice(TELEGRAM_PREFIX.length);
  if (stored.startsWith(MEDIA_PREFIX)) {
    const media = await Media.findById(Number(stored.slice(MEDIA_PREFIX.length)));
    return media ? { source: media.data, filename: 'photo.jpg' } : null;
  }
  return stored;
}

/** Fayl boshidagi baytlar bo'yicha rasm turini aniqlaydi (Content-Type'ga ishonilmaydi). */
function detectImageMime(buffer) {
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

/** Mini App'dan yuklangan rasmni saqlaydi: Cloudinary, bo'lmasa PostgreSQL. */
async function saveImageBuffer(buffer, mime, folder = 'products') {
  if (getCloudinary()) {
    try {
      const result = await uploadBuffer(buffer, folder);
      return result.secure_url;
    } catch (err) {
      logger.error("Cloudinary'ga yuklashda xato, rasm bazaga saqlanadi:", err);
    }
  }
  const media = await Media.create({ data: buffer, mime });
  return `${MEDIA_PREFIX}${media.id}`;
}

const CONTENT_TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/** Telegram'dagi rasmni HTTP javobga oqim sifatida uzatadi. */
async function streamTelegramFile(fileId, res) {
  if (!FILE_ID_RE.test(fileId)) {
    res.status(400).end();
    return;
  }
  const { res: upstream, filePath } = await fetchTelegramFile(fileId);
  const ext = filePath.split('.').pop().toLowerCase();
  res.setHeader('Content-Type', CONTENT_TYPES[ext] || 'image/jpeg');
  res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
  const length = upstream.headers.get('content-length');
  if (length) res.setHeader('Content-Length', length);
  Readable.fromWeb(upstream.body).pipe(res);
}

module.exports = {
  TELEGRAM_PREFIX,
  MEDIA_PREFIX,
  saveTelegramPhoto,
  saveImageBuffer,
  detectImageMime,
  publicImageUrl,
  telegramPhotoInput,
  streamTelegramFile,
};
