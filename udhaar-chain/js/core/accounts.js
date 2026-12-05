// accounts.js — several accounts on one device (e.g. a family phone, or testing a
// shop and several customers on one laptop). Each account is a separate, separately
// encrypted database. Only the list of account IDs is kept in localStorage — names
// stay encrypted, so the lock screen shows role + key fingerprint + date only.
//
// Switching account always reloads the page, so keys unlocked for one account can
// never be used by another: the unlocked session lives only in memory.

import { useProfile, peekIdentity, deleteProfile } from './db.js';
import { keyFingerprint } from './crypto.js';

const LIST = 'udhaar.accounts';
const ACTIVE = 'udhaar.active';
const FAIL = 'udhaar.fail.';
const clean = (id) => String(id || '').replace(/[^a-z0-9-]/gi, '').slice(0, 24);

function ls(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
}
function lsSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } }

let current = '';

/** Decide which account this tab uses: ?profile=… in the URL, else the last one used. */
export function boot() {
  const url = new URLSearchParams(location.search).get('profile');
  current = url !== null ? clean(url) : clean(ls(ACTIVE, ''));
  const ids = ls(LIST, []);
  if (!ids.includes(current)) lsSet(LIST, [...ids, current]);
  useProfile(current);
  return current;
}

export const currentId = () => current;

/** All accounts that have been set up, with what can be shown while locked. */
export async function list() {
  const ids = [...new Set(['', ...ls(LIST, [])])];
  const out = [];
  for (const id of ids) {
    const info = await peekIdentity(id);
    if (info) out.push({ id, role: info.role, createdAt: info.createdAt, key: await keyFingerprint(info.pub), current: id === current });
  }
  return out;
}

/** Open an account in this tab (reloads, so no unlocked key survives the switch). */
export function switchTo(id) {
  lsSet(ACTIVE, clean(id));
  const u = new URL(location.href);
  if (id) u.searchParams.set('profile', clean(id)); else u.searchParams.delete('profile');
  u.hash = '#/';
  const now = new URL(location.href);
  if (now.pathname === u.pathname && now.search === u.search) { location.hash = '#/'; location.reload(); }
  else location.href = u.toString();
}

/** Start a brand-new empty account and open it. */
export function createNew() {
  const id = 'a' + Date.now().toString(36);
  lsSet(LIST, [...ls(LIST, []), id]);
  switchTo(id);
}

/** Erase an account completely (data + keys). Cannot be undone without a backup file. */
export async function erase(id) {
  await deleteProfile(clean(id));
  lsSet(LIST, ls(LIST, []).filter(x => x !== clean(id)));
  try { localStorage.removeItem(FAIL + clean(id)); } catch { /* ignore */ }
}

/* ---------- wrong-PIN protection ----------
   After 5 wrong PINs the account is locked for 30 s, doubling each further miss
   (max 1 hour). Slows down someone guessing a 4-digit PIN on the phone itself. */
export function pinWait() {
  const f = ls(FAIL + current, { n: 0, until: 0 });
  return Math.max(0, f.until - Date.now());
}
export function pinFailed() {
  const f = ls(FAIL + current, { n: 0, until: 0 });
  f.n += 1;
  if (f.n >= 5) f.until = Date.now() + Math.min(3600e3, 30e3 * 2 ** (f.n - 5));
  lsSet(FAIL + current, f);
  return f.n;
}
export function pinOk() { try { localStorage.removeItem(FAIL + current); } catch { /* ignore */ } }
