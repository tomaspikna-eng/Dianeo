// Lokálne šifrované úložisko (SQLite + SQLCipher). Kľúč je náhodný a uložený v SecureStore.
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const KEY_NAME = 'dianeo.db.key';
let db = null;
let opening = null;

export function openDB() {
  if (db) return Promise.resolve(db);
  if (!opening) opening = init().catch((e) => { opening = null; throw e; });
  return opening;
}

async function init() {
  let key = await SecureStore.getItemAsync(KEY_NAME);
  if (!key) {
    const bytes = await Crypto.getRandomBytesAsync(32);
    key = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    await SecureStore.setItemAsync(KEY_NAME, key);
  }
  if (!/^[a-f0-9]{64}$/.test(key)) throw new Error('Poškodený lokálny kľúč úložiska.');
  const handle = await SQLite.openDatabaseAsync('dianeo.db');
  try {
    // PRAGMA key musí byť prvý príkaz nad databázou
    await handle.execAsync(`PRAGMA key = "x'${key}'";`);
    const cipher = await handle.getFirstAsync('PRAGMA cipher_version;');
    if (!cipher || !cipher.cipher_version) {
      throw new Error('Šifrovanie (SQLCipher) nie je dostupné. Použi APK zostavené cez EAS, nie Expo Go.');
    }
    await handle.execAsync(`
      CREATE TABLE IF NOT EXISTS entries (id TEXT PRIMARY KEY NOT NULL, type TEXT NOT NULL, at TEXT NOT NULL, data TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS entries_at ON entries(at);
      CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY NOT NULL, v TEXT NOT NULL);
    `);
    db = handle;
    return db;
  } catch (e) {
    await handle.closeAsync().catch(() => {});
    throw e;
  }
}

export async function loadEntries() {
  const d = await openDB();
  const rows = await d.getAllAsync('SELECT data FROM entries ORDER BY at DESC');
  return rows.map((r) => JSON.parse(r.data));
}

export async function saveEntry(entry) {
  const d = await openDB();
  await d.runAsync(
    'INSERT INTO entries (id, type, at, data) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET type = excluded.type, at = excluded.at, data = excluded.data',
    entry.id, entry.type, entry.at, JSON.stringify(entry),
  );
}

export async function deleteEntry(id) {
  const d = await openDB();
  await d.runAsync('DELETE FROM entries WHERE id = ?', id);
}

export async function getValue(k, fallback) {
  const d = await openDB();
  const row = await d.getFirstAsync('SELECT v FROM kv WHERE k = ?', k);
  return row ? JSON.parse(row.v) : fallback;
}

export async function setValue(k, value) {
  const d = await openDB();
  await d.runAsync('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, JSON.stringify(value));
}

export async function wipeAll() {
  const d = await openDB();
  await d.execAsync('DELETE FROM entries; DELETE FROM kv;');
}
