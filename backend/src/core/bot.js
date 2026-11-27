const https = require('https');
const { Telegraf } = require('telegraf');
const config = require('../config/default');

/**
 * Yagona bot instansiyasi: boshqa fayllar shu yerdan oladi.
 * keepAlive o'chiq: uzoq turib qolgan ulanish qayta ishlatilganda ECONNRESET bo'lmasin.
 */
const bot = new Telegraf(config.botToken, {
  handlerTimeout: 60_000,
  telegram: { agent: new https.Agent({ keepAlive: false }) },
});

module.exports = bot;
