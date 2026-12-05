// db.js — tiny promise wrapper around IndexedDB (the phone's local database).
// Every write resolves only after the transaction has COMMITTED, so when the
// UI says "saved", the entry survives a power cut or a dead battery.

let DB_NAME = 'udhaar-chain';
const DB_VERSION = 2; // v2 adds the 'shops' store (several shops per shopkeeper)
let dbPromise = null;

/**
 * Use a separate database "profile" (e.g. ?profile=customer in the URL).
 * Lets one laptop run a shop and a customer side by side for testing.
 */
export function useProfile(profile) {
  if (dbPromise) dbPromise.then(db => db.close()).catch(() => {});
  DB_NAME = dbNameFor(profile);
  dbPromise = null;
}
export const dbNameFor = (profile) => (profile ? 'udhaar-chain-' + profile : 'udhaar-chain');

/** Read another profile's public identity (role + public key) without unlocking it. */
export function peekIdentity(profile) {
  return new Promise((resolve) => {
    const req = indexedDB.open(dbNameFor(profile)); // no version: never upgrades an existing DB
    req.onupgradeneeded = () => { req.transaction.abort(); }; // does not exist: don't create it
    req.onerror = () => resolve(null);
    req.onsuccess = () => {
      const db = req.result;
      try {
        const g = db.transaction('meta').objectStore('meta').get('identity');
        g.onsuccess = () => { db.close(); const v = g.result; resolve(v ? { role: v.role, pub: v.pub, createdAt: v.createdAt } : null); };
        g.onerror = () => { db.close(); resolve(null); };
      } catch { db.close(); resolve(null); }
    };
  });
}

/** Permanently delete a profile's whole database. */
export function deleteProfile(profile) {
  return new Promise((resolve) => {
    const name = dbNameFor(profile);
    if (name === DB_NAME && dbPromise) { dbPromise.then(db => db.close()).catch(() => {}); dbPromise = null; }
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

export const STORES = ['meta', 'ledgers', 'entries', 'pending', 'blobs', 'passports', 'shops'];

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (ev) => {
      const db = req.result;
      if (ev.oldVersion < 1) {
        db.createObjectStore('meta');                                 // key → value
        db.createObjectStore('ledgers', { keyPath: 'lid' });
        const e = db.createObjectStore('entries', { keyPath: ['lid', 'seq'] });
        e.createIndex('lid', 'lid');
        db.createObjectStore('pending', { keyPath: 'lid' });
        db.createObjectStore('blobs', { keyPath: 'id' });
        db.createObjectStore('passports', { keyPath: 'id' });
      }
      if (ev.oldVersion < 2) db.createObjectStore('shops', { keyPath: 'id' }); // extra shops
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(storeNames, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    let tx;
    try { tx = db.transaction(storeNames, mode, { durability: 'strict' }); }
    catch { tx = db.transaction(storeNames, mode); }
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
    const r = fn(tx);
    if (r && 'onsuccess' in r) r.onsuccess = () => { result = r.result; };
  });
}

export const get = (store, key) => run([store], 'readonly', tx => tx.objectStore(store).get(key));
export const getAll = (store) => run([store], 'readonly', tx => tx.objectStore(store).getAll());
export const del = (store, key) => run([store], 'readwrite', tx => tx.objectStore(store).delete(key));
export const put = (store, value, key) =>
  run([store], 'readwrite', tx => (key === undefined ? tx.objectStore(store).put(value) : tx.objectStore(store).put(value, key)));
export const getAllByIndex = (store, index, value) =>
  run([store], 'readonly', tx => tx.objectStore(store).index(index).getAll(value));

/** Raw dump of every store (values stay encrypted) — used for backup files. */
export async function dumpAll() {
  const out = {};
  for (const s of STORES) {
    if (s === 'meta') {
      const db = await openDB();
      out.meta = await new Promise((resolve, reject) => {
        const rows = [];
        const req = db.transaction('meta').objectStore('meta').openCursor();
        req.onsuccess = () => {
          const c = req.result;
          if (c) { rows.push([c.key, c.value]); c.continue(); } else resolve(rows);
        };
        req.onerror = () => reject(req.error);
      });
    } else {
      out[s] = await getAll(s);
    }
  }
  return out;
}

/** Replace all data with a dump (backup restore). One transaction: all or nothing. */
export async function restoreAll(dump) {
  await run(STORES, 'readwrite', tx => {
    for (const s of STORES) tx.objectStore(s).clear();
    for (const [k, v] of dump.meta || []) tx.objectStore('meta').put(v, k);
    for (const s of STORES.filter(x => x !== 'meta')) {
      for (const row of dump[s] || []) tx.objectStore(s).put(row);
    }
  });
}

export async function wipeAll() {
  await run(STORES, 'readwrite', tx => { for (const s of STORES) tx.objectStore(s).clear(); });
}
