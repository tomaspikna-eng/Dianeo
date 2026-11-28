// Komunikácia so serverom DIANEO (Vercel → Claude) a s Open Food Facts.
import { itemFromOFF } from './logic';

const API_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '');
const APP_TOKEN = process.env.EXPO_PUBLIC_APP_TOKEN || '';
const OFF_UA = 'DIANEO/0.2 (Android; mobilná aplikácia)';

export const apiConfigured = () => /^https:\/\//.test(API_URL) && APP_TOKEN.length >= 24;

async function request(url, options, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Server neodpovedal včas. Skús to znova.');
    throw new Error('Nie je pripojenie k internetu alebo je server nedostupný.');
  } finally {
    clearTimeout(timer);
  }
}

// mode: 'photo' | 'label' | 'text'
export async function analyzeFood({ mode, image, text }) {
  if (!apiConfigured()) throw new Error('Aplikácia nemá nastavený server (EXPO_PUBLIC_API_URL a EXPO_PUBLIC_APP_TOKEN v eas.json).');
  const res = await request(
    `${API_URL}/api/analyze`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dianeo-token': APP_TOKEN },
      body: JSON.stringify(mode === 'text' ? { mode, text } : { mode, image, mediaType: 'image/jpeg' }),
    },
    60000,
  );
  let data = null;
  try {
    data = await res.json();
  } catch {
    // ignore
  }
  if (!res.ok) throw new Error(data?.error || `Chyba servera (${res.status}).`);
  return data;
}

export async function checkServer() {
  if (!apiConfigured()) return { ok: false, error: 'Server nie je nastavený.' };
  try {
    const res = await request(`${API_URL}/api/health`, { headers: { 'x-dianeo-token': APP_TOKEN } }, 15000);
    const data = await res.json();
    return res.ok ? data : { ok: false, error: data?.error || `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export async function lookupEAN(code) {
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) throw new Error('Neplatný EAN kód.');
  const fields = 'product_name,product_name_sk,product_name_cs,brands,nutriments,serving_quantity';
  const res = await request(
    `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${fields}`,
    { headers: { 'User-Agent': OFF_UA } },
    15000,
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Databáza Open Food Facts je momentálne nedostupná.');
  const data = await res.json();
  if (data.status !== 1 || !data.product) return null;
  return itemFromOFF(data.product, code);
}
