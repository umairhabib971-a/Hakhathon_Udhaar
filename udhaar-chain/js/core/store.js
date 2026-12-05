// store.js — the encrypted data layer. Everything personal (names, amounts,
// notes, photos, the private key) is AES-GCM encrypted with a key derived from
// the user's PIN before it touches IndexedDB. Only settings and the role are
// stored in plain form (they are needed to draw the lock screen).

import * as db from './db.js';
import * as C from './crypto.js';
import { b64u, unb64u } from './util.js';

let session = null; // { aesKey, privKey, pub, name, role, shops: [...] } while unlocked

const DEFAULT_SETTINGS = { lang: 'ur', numerals: 'western', power: 'auto', talk: true };

/* ---------- settings (plain) ---------- */
export async function getSettings() {
  return { ...DEFAULT_SETTINGS, ...((await db.get('meta', 'settings')) || {}) };
}
export async function saveSettings(patch) {
  const s = { ...(await getSettings()), ...patch };
  await db.put('meta', s, 'settings');
  return s;
}

/* ---------- identity & session ---------- */
export async function identityInfo() {
  const idn = await db.get('meta', 'identity');
  return idn ? { role: idn.role, pub: idn.pub } : null;
}

export async function setup({ role, name, pin }) {
  const salt = C.randomBytes(16);
  const aesKey = await C.deriveKey(pin, salt);
  const id = await C.generateIdentity();
  await db.put('meta', {
    role,
    pub: id.pub,
    salt: b64u(salt),
    iter: C.PBKDF2_ITERATIONS,
    privBox: await C.encryptBytes(aesKey, id.pkcs8),
    nameBox: await C.encryptJSON(aesKey, { name }),
    createdAt: Date.now(),
  }, 'identity');
  if (navigator.storage && navigator.storage.persist) {
    try { await navigator.storage.persist(); } catch { /* best effort */ }
  }
  return unlock(pin);
}

export async function unlock(pin) {
  const idn = await db.get('meta', 'identity');
  if (!idn) return false;
  const aesKey = await C.deriveKey(pin, unb64u(idn.salt), idn.iter);
  let pkcs8;
  try { pkcs8 = await C.decryptBytes(aesKey, idn.privBox); } catch { return false; } // wrong PIN
  const privKey = await C.importPrivate(pkcs8);
  const { name } = await C.decryptJSON(aesKey, idn.nameBox);
  session = { aesKey, privKey, pub: idn.pub, name, role: idn.role, shops: [] };
  if (idn.role === 'shop') {
    // Shop #1 uses the account key. Extra shops each have their OWN key pair, so every
    // shop is a separate identity to its customers.
    session.shops.push({ id: 'main', name, pub: idn.pub, privKey, createdAt: idn.createdAt });
    for (const row of await db.getAll('shops')) {
      const s = await C.decryptJSON(aesKey, row.box);
      session.shops.push({ id: row.id, name: s.name, pub: s.pub, createdAt: s.createdAt,
        privKey: await C.importPrivate(unb64u(s.pkcs8)) });
    }
    session.shops.sort((a, b) => (a.id === 'main' ? -1 : b.id === 'main' ? 1 : a.createdAt - b.createdAt));
    const saved = await db.get('meta', 'activeShop');
    session.activeShop = session.shops.some(x => x.id === saved) ? saved : 'main';
  }
  return true;
}

/**
 * The current identity. For a shopkeeper this is the ACTIVE shop
 * (its name, public key and signing key); `accountName` is the account's name.
 */
export function me() {
  if (!session) return null;
  if (session.role !== 'shop') return session;
  const shop = session.shops.find(x => x.id === session.activeShop) || session.shops[0];
  return { ...session, accountName: session.name, name: shop.name, pub: shop.pub, privKey: shop.privKey, shopId: shop.id };
}

/* ---------- several shops per shopkeeper ---------- */
export function listShops() {
  return session && session.shops ? session.shops.map(({ id, name, pub, createdAt }) => ({ id, name, pub, createdAt })) : [];
}
export function shopByPub(pub) {
  return session && session.shops ? session.shops.find(x => x.pub === pub) || null : null;
}
export async function addShop(name) {
  const id = 's' + Date.now().toString(36);
  const ident = await C.generateIdentity();
  const createdAt = Date.now();
  await db.put('shops', { id, box: await C.encryptJSON(key(), { name, pub: ident.pub, pkcs8: b64u(ident.pkcs8), createdAt }) });
  session.shops.push({ id, name, pub: ident.pub, createdAt, privKey: await C.importPrivate(ident.pkcs8) });
  return { id, name, pub: ident.pub, createdAt };
}
export async function setActiveShop(id) {
  if (!session.shops.some(x => x.id === id)) throw new Error('no-shop');
  session.activeShop = id;
  await db.put('meta', id, 'activeShop');
}
export function lock() { session = null; }

function key() {
  if (!session) throw new Error('locked');
  return session.aesKey;
}
const enc = obj => C.encryptJSON(key(), obj);
const dec = box => C.decryptJSON(key(), box);

/* ---------- ledgers (one per shop–customer pair) ---------- */
export async function saveLedger(ledger) {
  await db.put('ledgers', { lid: ledger.lid, box: await enc(ledger) });
}
export async function getLedger(lid) {
  const row = await db.get('ledgers', lid);
  return row ? dec(row.box) : null;
}
export async function listLedgers() {
  const rows = await db.getAll('ledgers');
  return Promise.all(rows.map(r => dec(r.box)));
}

/* ---------- entries (add-only) ---------- */
export async function appendEntry(rec) {
  const exists = await db.get('entries', [rec.lid, rec.seq]);
  if (exists) throw new Error('entry-exists'); // add-only: never overwrite
  await db.put('entries', { lid: rec.lid, seq: rec.seq, box: await enc(rec) });
}
export async function getEntries(lid) {
  const rows = await db.getAllByIndex('entries', 'lid', lid);
  const recs = await Promise.all(rows.map(r => dec(r.box)));
  return recs.sort((a, b) => a.seq - b.seq);
}
/** DEMO ONLY: rewrite a stored entry behind the chain's back to show tamper detection. */
export async function _demoOverwriteEntry(rec) {
  await db.put('entries', { lid: rec.lid, seq: rec.seq, box: await enc(rec) });
}

/* ---------- pending proposals (never part of the chain until approved) ---------- */
export async function savePending(p) { await db.put('pending', { lid: p.lid, box: await enc(p) }); }
export async function getPending(lid) {
  const row = await db.get('pending', lid);
  if (!row) return null;
  const p = await dec(row.box);
  if (p.ss && !p.sig) { p.sig = p.ss; p.by = 'shop'; } // data saved by app v1.0
  return p;
}
export async function deletePending(lid) { await db.del('pending', lid); }

/* ---------- blobs (evidence photos) ---------- */
export async function saveBlob(id, bytes) {
  await db.put('blobs', { id, box: await C.encryptBytes(key(), bytes) });
}
export async function getBlob(id) {
  const row = await db.get('blobs', id);
  return row ? C.decryptBytes(key(), row.box) : null;
}

/* ---------- passports received by a customer ---------- */
export async function savePassport(p) { await db.put('passports', { id: p.id, box: await enc(p) }); }
export async function listPassports() {
  const rows = await db.getAll('passports');
  return Promise.all(rows.map(r => dec(r.box)));
}

/* ---------- small encrypted key/value (demo tamper undo, etc.) ---------- */
export async function setSecret(name, value) { await db.put('meta', await enc(value), 'secret:' + name); }
export async function getSecret(name) {
  const box = await db.get('meta', 'secret:' + name);
  return box ? dec(box) : null;
}
export async function delSecret(name) { await db.del('meta', 'secret:' + name); }

/* ---------- backup ---------- */
export async function exportBackup() {
  return { format: 'udhaar-chain-backup', version: 1, createdAt: Date.now(), data: await db.dumpAll() };
}
/** Restores a backup and checks the PIN opens it. Data inside stays encrypted. */
export async function importBackup(obj, pin) {
  if (!obj || obj.format !== 'udhaar-chain-backup' || !obj.data) throw new Error('bad-backup');
  const current = await db.dumpAll();
  await db.restoreAll(obj.data);
  if (!(await unlock(pin))) { await db.restoreAll(current); throw new Error('bad-pin'); }
  return true;
}

export async function resetEverything() { session = null; await db.wipeAll(); }
