const fs = require('fs');
const path = require('path');

const LOG_DIR = path.resolve(__dirname, '../../logs');
const ERROR_FILE = path.join(LOG_DIR, 'error.log');

function timestamp() {
  return new Date().toISOString();
}

function stringify(value) {
  if (value instanceof Error) {
    const extra = value.description ? ` (${value.description})` : '';
    return `${value.stack || value.message}${extra}`;
  }
  if (typeof value === 'object' && value !== null) {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

/** Bot tokeni va baza parolini logga yozmaslik uchun yashiradi. */
function redact(text) {
  return text
    .replace(/bot\d{5,}:[A-Za-z0-9_-]{20,}/g, 'bot[TOKEN]')
    .replace(/(postgres(?:ql)?:\/\/[^:/\s]+:)[^@\s]+@/gi, '$1[PAROL]@');
}

function format(level, args) {
  return redact(`[${timestamp()}] ${level} ${args.map(stringify).join(' ')}`);
}

function writeToFile(line) {
  if (process.env.VERCEL) return; // Vercel'da fayl tizimi faqat o'qish uchun: loglar konsolda ko'rinadi
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.appendFileSync(ERROR_FILE, `${line}\n`);
  } catch {
    // Faylga yozib bo'lmasa ham ilova to'xtamasin
  }
}

const logger = {
  info: (...args) => console.log(format('INFO ', args)),
  warn: (...args) => {
    const line = format('WARN ', args);
    console.warn(line);
    writeToFile(line);
  },
  error: (...args) => {
    const line = format('ERROR', args);
    console.error(line);
    writeToFile(line);
  },
};

module.exports = logger;
