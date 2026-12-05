// chain.js — the ledger rules: hash chain, balance, validation, verification.
// Pure logic: no storage, no UI. Used identically by the shop and the customer,
// which is why both phones always agree.

import { canonical, normalizeText } from './util.js';
import { sha256Hex, verify } from './crypto.js';

/** Entry types. Codes are single letters to keep QR codes small. */
export const T = { CREDIT: 'C', PAYMENT: 'P', CORRECTION: 'X', SETTLE: 'S' };
/** How the customer confirmed: 'sig' = signed on own phone, 'thumb' = Angootha Mode on shop phone. */
export const MODE = { SIGNED: 'sig', THUMB: 'thumb' };
export const MAX_AMOUNT = 10000000; // Rs 1 crore per entry

export function genesis(lid) {
  return sha256Hex('UDHAAR-CHAIN-GENESIS:' + lid);
}

export function hashBody(body) {
  return sha256Hex(canonical(body));
}

export async function ledgerId(shopPub, custPub) {
  return (await sha256Hex(shopPub + '|' + custPub)).slice(0, 16);
}

/** Balance = credits − payments ± corrections. Positive = customer owes the shop. */
export function balanceOf(records) {
  let b = 0;
  for (const r of records) {
    const { t, a } = r.body;
    if (t === T.CREDIT) b += a;
    else if (t === T.PAYMENT) b -= a;
    else if (t === T.CORRECTION) b += a; // signed amount
  }
  return b;
}

export function totals(records) {
  let credit = 0, paid = 0;
  for (const r of records) {
    if (r.body.t === T.CREDIT) credit += r.body.a;
    if (r.body.t === T.PAYMENT) paid += r.body.a;
    if (r.body.t === T.CORRECTION) credit += r.body.a;
  }
  return { credit, paid };
}

/**
 * Business rules for a new entry. Returns an error code or null.
 * Overpayment rule (stated design choice): payments larger than the balance are BLOCKED.
 */
export function validateNew(records, type, amount) {
  const bal = balanceOf(records);
  const last = records[records.length - 1];
  if (!Number.isInteger(amount)) return 'amount-invalid';
  switch (type) {
    case T.CREDIT:
      if (amount <= 0 || amount > MAX_AMOUNT) return 'amount-invalid';
      return null;
    case T.PAYMENT:
      if (amount <= 0) return 'amount-invalid';
      if (amount > bal) return 'overpay';
      return null;
    case T.CORRECTION:
      if (amount === 0 || Math.abs(amount) > MAX_AMOUNT) return 'amount-invalid';
      if (bal + amount < 0) return 'overpay';
      return null;
    case T.SETTLE:
      if (amount !== 0) return 'amount-invalid';
      if (!records.length) return 'nothing-to-settle';
      if (bal !== 0) return 'not-zero';
      if (last && last.body.t === T.SETTLE) return 'already-settled';
      return null;
    default:
      return 'type-invalid';
  }
}

/** Build the body of the next entry, linked to the previous one by its hash. */
export async function buildBody(lid, records, { type, amount, note, mode, evidence, ref, origin }) {
  const last = records[records.length - 1];
  return {
    v: 1,
    l: lid,
    q: last ? last.seq + 1 : 1,          // sequence number
    t: type,
    a: amount,
    n: normalizeText(note) || undefined, // optional note
    r: ref || undefined,                 // corrected entry number
    m: mode,
    e: evidence || undefined,            // SHA-256 of evidence photo
    o: origin || undefined,              // 'K' = proposed by the customer (payment claim)
    ts: Date.now(),                      // phone clock: informative, not proof
    p: last ? last.hash : await genesis(lid),
  };
}

/** The number the next entry must link to. */
export async function headOf(lid, records) {
  const last = records[records.length - 1];
  return { seq: last ? last.seq : 0, hash: last ? last.hash : await genesis(lid) };
}

/**
 * Re-check every link and every signature.
 * Returns { ok: true } or { ok: false, seq, reason }.
 */
export async function verifyChain(ledger, records) {
  let prev = await genesis(ledger.lid);
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    const b = r.body;
    if (r.seq !== i + 1 || b.q !== r.seq || b.l !== ledger.lid) return { ok: false, seq: r.seq, reason: 'order' };
    const h = await hashBody(b);
    if (h !== r.hash) return { ok: false, seq: r.seq, reason: 'hash' };   // entry content was edited
    if (b.p !== prev) return { ok: false, seq: r.seq, reason: 'link' };   // chain was cut or reordered
    if (!(await verify(ledger.shopPub, h, r.ss))) return { ok: false, seq: r.seq, reason: 'shop-sig' };
    if (b.m === MODE.SIGNED) {
      if (!ledger.custPub || !(await verify(ledger.custPub, h, r.cs))) return { ok: false, seq: r.seq, reason: 'cust-sig' };
    }
    prev = h;
  }
  return { ok: true };
}

/** 6-character code printed on paper slips and SMS receipts. */
export function checkCode(hash) {
  return hash.slice(0, 6).toUpperCase();
}

/** Compact fingerprint list used by the dispute finder: "hash8:type:amount" per entry. */
export async function fingerprintList(records, limit = 60) {
  const from = Math.max(0, records.length - limit);
  const out = [];
  for (const r of records.slice(from)) {
    out.push((await hashBody(r.body)).slice(0, 8) + ':' + r.body.t + ':' + r.body.a);
  }
  return { from: from + 1, list: out, count: records.length };
}

/**
 * Compare my records with the other phone's fingerprint list.
 * Uses RECOMPUTED hashes, so an edited entry is caught even if its stored hash was kept.
 */
export async function compareWith(records, theirs) {
  const mine = await fingerprintList(records, records.length);
  const myList = mine.list; // starts at seq 1
  for (let i = 0; i < theirs.list.length; i++) {
    const seq = theirs.from + i;
    const m = myList[seq - 1];
    if (m === undefined) break;
    if (m.split(':')[0] !== theirs.list[i].split(':')[0]) {
      const [, mt, ma] = m.split(':');
      const [, tt, ta] = theirs.list[i].split(':');
      return { status: 'differ', seq, mine: { t: mt, a: Number(ma) }, theirs: { t: tt, a: Number(ta) } };
    }
  }
  if (records.length === theirs.count) return { status: 'same', count: records.length };
  if (records.length > theirs.count) return { status: 'i-have-more', extra: records.length - theirs.count };
  return { status: 'they-have-more', extra: theirs.count - records.length };
}
