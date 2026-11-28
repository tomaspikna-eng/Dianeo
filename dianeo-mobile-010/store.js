import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
let db,opening;
export function openStore(){if(db)return Promise.resolve(db);if(!opening)opening=initialize().catch(e=>{opening=null;throw e;});return opening;}
async function initialize(){let key=await SecureStore.getItemAsync('dianeo.db.key');if(!key){key=Array.from(await Crypto.getRandomBytesAsync(32),x=>x.toString(16).padStart(2,'0')).join('');await SecureStore.setItemAsync('dianeo.db.key',key);}const candidate=await SQLite.openDatabaseAsync('dianeo-demo.db');try{const cipher=await candidate.getFirstAsync('PRAGMA cipher_version');if(!cipher?.cipher_version)throw Error('SQLCipher nie je dostupný. Použi natívny APK build, nie Expo Go.');if(!/^[a-f0-9]{64}$/.test(key))throw Error('Neplatný lokálny kľúč.');await candidate.execAsync(`PRAGMA key = "x'${key}'";`);await candidate.execAsync('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);');db=candidate;return db;}catch(e){await candidate.closeAsync();throw e;}}
export async function load(k,fallback){const d=await openStore();const r=await d.getFirstAsync('SELECT v FROM kv WHERE k=?',k);return r?JSON.parse(r.v):fallback;}
export async function save(k,value){const d=await openStore();await d.runAsync('INSERT INTO kv(k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',k,JSON.stringify(value));}
