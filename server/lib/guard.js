// Jednoduchá ochrana endpointov: aplikačný token + limit požiadaviek.
// POZOR: token je zabudovaný v APK, dá sa z neho vytiahnuť. Je to len prvá bariéra.
// Pred produkčným vydaním doplň Play Integrity (Android) / App Attest (iOS)
// a v Anthropic Console nastav mesačný limit výdavkov.

const crypto = require('node:crypto');

const WINDOW_MS = 60_000;
const hits = new Map();

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function checkToken(req) {
  const expected = process.env.APP_TOKEN || '';
  if (expected.length < 24) return false;
  return safeEqual(req.headers['x-dianeo-token'] || '', expected);
}

// Limit platí pre jednu inštanciu funkcie – na Verceli ich môže bežať viac.
function rateLimited(req, limit = Number(process.env.RATE_LIMIT_PER_MIN || 20)) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > limit;
}

module.exports = { checkToken, rateLimited, _hits: hits };
