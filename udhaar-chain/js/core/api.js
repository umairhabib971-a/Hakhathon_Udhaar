// api.js — THE "BACKEND" API.
// The frontend (js/ui/*) calls ONLY these functions. Each one combines the
// encrypted store, the chain rules, crypto and the QR protocol. Nothing here
// touches the DOM, so this file can be unit-tested in Node.

import * as S from './store.js';
import * as Ch from './chain.js';
import * as C from './crypto.js';
import { encode, decode, signed } from './protocol.js';
import { canonical, normalizeText, randomId } from './util.js';

export { decode as decodeQR };
export const { T, MODE } = Ch;

export class AppError extends Error {
  constructor(code, extra) { super(code); this.code = code; Object.assign(this, extra); }
}
const need = (cond, code, extra) => { if (!cond) throw new AppError(code, extra); };
const meOrThrow = () => { const m = S.me(); need(m, 'locked'); return m; };
/** Who signs for this ledger: the shop that owns it (shopkeeper), or me (customer). */
function signerFor(ledger) {
  const m = meOrThrow();
  if (m.role !== 'shop') return m;
  const shop = S.shopByPub(ledger.shopPub);
  need(shop, 'no-ledger');
  return { ...m, name: shop.name, pub: shop.pub, privKey: shop.privKey };
}

/* =========================================================
   SESSION
   ========================================================= */
export const identityInfo = S.identityInfo;
export const setup = ({ role, name, pin }) => S.setup({ role, name: normalizeText(name), pin });
export const unlock = S.unlock;
export const lock = S.lock;
export const me = S.me;
export const getSettings = S.getSettings;
export const saveSettings = S.saveSettings;
export const exportBackup = S.exportBackup;
export const importBackup = S.importBackup;
export const resetEverything = S.resetEverything;
export const getBlob = S.getBlob;
export const myFingerprint = async () => C.keyFingerprint(meOrThrow().pub);

/* =========================================================
   READ MODELS (both roles)
   ========================================================= */
export async function ledgerView(lid) {
  const ledger = await S.getLedger(lid);
  need(ledger, 'no-ledger');
  const records = await S.getEntries(lid);
  const integrity = await Ch.verifyChain(ledger, records);
  return {
    ledger,
    records,
    balance: Ch.balanceOf(records),
    totals: Ch.totals(records),
    integrity,
    pending: await S.getPending(lid),
    partnerName: S.me().role === 'shop' ? ledger.custName : ledger.shopName,
  };
}

export async function overview(shopId) {
  const m = meOrThrow();
  let ledgers = await S.listLedgers();
  if (m.role === 'shop') { // only the customers of the chosen (default: active) shop
    const shop = S.listShops().find(x => x.id === (shopId || m.shopId));
    ledgers = ledgers.filter(l => shop && l.shopPub === shop.pub);
  }
  const rows = [];
  for (const l of ledgers) {
    const v = await ledgerView(l.lid);
    rows.push({ lid: l.lid, name: v.partnerName, mode: l.mode, balance: v.balance,
      ok: v.integrity.ok, pending: !!v.pending, count: v.records.length, createdAt: l.createdAt });
  }
  rows.sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name));
  return { rows, total: rows.reduce((s, r) => s + r.balance, 0) };
}

export const checkCode = Ch.checkCode;

/* =========================================================
   SHOPS (a shopkeeper can run several shops, each with many customers)
   ========================================================= */
export function listShops() { return S.listShops(); }

export async function addShop(name) {
  const m = meOrThrow();
  need(m.role === 'shop', 'wrong-mode');
  const clean = normalizeText(name);
  need(clean, 'name-required');
  return S.addShop(clean);
}

export async function setActiveShop(id) { meOrThrow(); await S.setActiveShop(id); }

/** Every shop with its customer count and total receivable. */
export async function shopsOverview() {
  const m = meOrThrow();
  const out = [];
  for (const shop of S.listShops()) {
    const ov = await overview(shop.id);
    out.push({ ...shop, customers: ov.rows.length, total: ov.total, active: shop.id === m.shopId,
      key: await C.keyFingerprint(shop.pub) });
  }
  return out;
}

/** Check a planned entry against the rules before asking anyone to confirm it. */
export async function checkNew(lid, type, amount) {
  const records = await S.getEntries(lid);
  const err = Ch.validateNew(records, type, amount);
  need(!err, err);
  const before = Ch.balanceOf(records);
  const after = Ch.balanceOf([...records, { body: { t: type, a: amount } }]);
  return { before, after };
}

/* =========================================================
   SHOPKEEPER
   ========================================================= */

/** Step 1 of pairing: QR the customer scans. */
export function pairOffer() {
  const m = meOrThrow();
  return encode({ t: 'PO', sn: m.name, sp: m.pub });
}

/** Step 3 of pairing: shop scans the customer's reply. */
export async function acceptPairReply(msg) {
  meOrThrow();
  need(msg.t === 'PA', 'wrong-code');
  const shop = S.shopByPub(msg.sp); // the reply names which of my shops it joined
  need(shop, 'not-for-me');
  need(await C.verify(msg.cp, signed.pairAccept(msg.sp, msg.cp), msg.s), 'bad-signature');
  const lid = await Ch.ledgerId(shop.pub, msg.cp);
  const existing = await S.getLedger(lid);
  if (existing) return existing;
  const ledger = { lid, mode: 'paired', shopPub: shop.pub, custPub: msg.cp,
    shopName: shop.name, custName: normalizeText(msg.cn), createdAt: Date.now() };
  await S.saveLedger(ledger);
  return ledger;
}

/** Customer without a smartphone (Angootha Mode / SMS / paper slip). */
export async function addNoPhoneCustomer({ name, phone }) {
  const m = meOrThrow();
  const clean = normalizeText(name);
  need(clean, 'name-required');
  const lid = (await C.sha256Hex(m.pub + '|nophone|' + randomId())).slice(0, 16);
  const ledger = { lid, mode: 'nophone', shopPub: m.pub, custPub: null, shopName: m.name,
    custName: clean, phone: (phone || '').replace(/[^\d+]/g, '') || undefined, createdAt: Date.now() };
  await S.saveLedger(ledger);
  return ledger;
}

/* ---------- two-signature proposals (EITHER side can start one) ----------
   Shopkeeper may propose any type. The customer may propose PAYMENTS only
   (a "payment claim"); the shop must approve it, because only the shop knows
   the cash was actually received. Credit is always the shopkeeper's decision. */
const partnerPub = (ledger, role) => (role === 'shop' ? ledger.custPub : ledger.shopPub);

/** Sign a proposal, keep it as pending, and return it (show it with proposalQR). */
export async function proposeEntry(lid, { type, amount, note, ref }) {
  const m = meOrThrow();
  const ledger = await S.getLedger(lid);
  need(ledger && ledger.mode === 'paired', 'no-ledger');
  if (m.role === 'customer') need(type === Ch.T.PAYMENT, 'only-payment');
  need(!(await S.getPending(lid)), 'pending-exists');
  const records = await S.getEntries(lid);
  const err = Ch.validateNew(records, type, amount);
  need(!err, err);
  const body = await Ch.buildBody(lid, records, { type, amount, note, ref, mode: Ch.MODE.SIGNED,
    origin: m.role === 'customer' ? 'K' : undefined });
  const hash = await Ch.hashBody(body);
  const pending = { lid, body, hash, sig: await C.sign(signerFor(ledger).privKey, hash), by: m.role, status: 'waiting', createdAt: Date.now() };
  await S.savePending(pending);
  return pending;
}

export function proposalQR(pending) {
  return encode({ t: 'EP', b: pending.body, h: pending.hash, s: pending.sig });
}

export async function cancelPending(lid) { await S.deletePending(lid); }

/** The proposer scans the other side's approval (or rejection). */
export async function applyApprovalOrRejection(msg) {
  const m = meOrThrow();
  need(msg.t === 'EA' || msg.t === 'ER', 'wrong-code');
  const ledger = await S.getLedger(msg.l);
  need(ledger, 'no-ledger');
  const other = partnerPub(ledger, m.role);
  const pending = await S.getPending(msg.l);
  if (!pending) {
    const recs = await S.getEntries(msg.l);
    const done = recs.find(r => r.seq === msg.q && r.hash === msg.h);
    need(done, 'no-pending');
    return { status: 'already', record: done, ledger };
  }
  need(pending.body.q === msg.q && pending.hash === msg.h, 'not-matching');
  if (msg.t === 'ER') {
    need(await C.verify(other, signed.reject(msg.h), msg.s), 'bad-signature');
    pending.status = 'rejected';
    await S.savePending(pending); // stays pending, never added to the chain
    return { status: 'rejected', ledger };
  }
  need(await C.verify(other, msg.h, msg.s), 'bad-signature');
  const head = await Ch.headOf(msg.l, await S.getEntries(msg.l));
  if (head.hash !== pending.body.p) { await S.deletePending(msg.l); throw new AppError('stale-pending'); }
  const record = { lid: msg.l, seq: msg.q, body: pending.body, hash: msg.h,
    ss: m.role === 'shop' ? pending.sig : msg.s,
    cs: m.role === 'shop' ? msg.s : pending.sig, savedAt: Date.now() };
  await S.appendEntry(record);
  await S.deletePending(msg.l);
  return { status: 'approved', record, ledger };
}

/** Angootha Mode: customer confirms on the shop phone (thumb hold + optional slip photo). */
export async function recordThumbEntry(lid, { type, amount, note, ref, photoBytes }) {
  const m = meOrThrow();
  const ledger = await S.getLedger(lid);
  need(ledger && ledger.mode === 'nophone', 'no-ledger');
  const records = await S.getEntries(lid);
  const err = Ch.validateNew(records, type, amount);
  need(!err, err);
  let evidence;
  if (photoBytes && photoBytes.length) {
    evidence = await C.sha256BytesHex(photoBytes);
    await S.saveBlob(evidence, photoBytes);
  }
  const body = await Ch.buildBody(lid, records, { type, amount, note, ref, mode: Ch.MODE.THUMB, evidence });
  const hash = await Ch.hashBody(body);
  const record = { lid, seq: body.q, body, hash, ss: await C.sign(signerFor(ledger).privKey, hash), cs: null, savedAt: Date.now() };
  await S.appendEntry(record);
  return record;
}

/** Paper slip check: find an entry by its 6-character code and test it against the chain. */
export async function findByCheckCode(code) {
  const c = String(code || '').trim().toUpperCase();
  need(/^[0-9A-F]{6}$/.test(c), 'code-invalid');
  for (const ledger of await S.listLedgers()) {
    const records = await S.getEntries(ledger.lid);
    const rec = records.find(r => Ch.checkCode(r.hash) === c);
    if (rec) {
      const contentOk = (await Ch.hashBody(rec.body)) === rec.hash;
      const chain = await Ch.verifyChain(ledger, records);
      const upto = records.filter(r => r.seq <= rec.seq);
      return { ledger, record: rec, contentOk, chainOk: chain.ok, balanceThen: Ch.balanceOf(upto),
        balanceNow: Ch.balanceOf(records), latest: rec.seq === records.length };
    }
  }
  return null;
}

/** Text for an SMS receipt (Roman Urdu so it shows on any basic phone). */
export async function smsReceipt(lid, seq) {
  const v = await ledgerView(lid);
  const r = v.records.find(x => x.seq === seq) || v.records[v.records.length - 1];
  need(r, 'no-entry');
  const word = { C: 'Udhaar', P: 'Wapsi', X: 'Durusti', S: 'Hisaab barabar' }[r.body.t];
  const d = new Date(r.body.ts);
  const date = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  const upto = Ch.balanceOf(v.records.filter(x => x.seq <= r.seq));
  return { phone: v.ledger.phone || '', text:
    `Udhaar Chain | ${v.ledger.shopName}\n${word} Rs ${Math.abs(r.body.a)} (#${r.seq})\nBaqaya Rs ${upto}\nCode ${Ch.checkCode(r.hash)} | ${date}` };
}

/** Udhaar Passport: signed repayment certificate, only when the account is settled to zero. */
export async function makePassport(lid) {
  const v = await ledgerView(lid);
  const m = signerFor(v.ledger);
  need(v.records.length && v.balance === 0, 'not-zero');
  need(v.integrity.ok, 'chain-broken');
  const body = { t: 'PP', sn: m.name, sp: m.pub, cn: v.ledger.custName, cp: v.ledger.custPub || undefined,
    k: v.records.length, cr: v.totals.credit, pd: v.totals.paid, ts: Date.now() };
  body.s = await C.sign(m.privKey, canonical(body));
  return encode(body);
}

/* =========================================================
   CUSTOMER
   ========================================================= */

/** Customer scans the shop's pairing QR → saves the shop and returns the reply QR. */
export async function joinShop(msg) {
  const m = meOrThrow();
  need(msg.t === 'PO', 'wrong-code');
  need(msg.sp !== m.pub, 'own-code');
  const lid = await Ch.ledgerId(msg.sp, m.pub);
  let ledger = await S.getLedger(lid);
  if (!ledger) {
    ledger = { lid, mode: 'paired', shopPub: msg.sp, custPub: m.pub,
      shopName: normalizeText(msg.sn), custName: m.name, createdAt: Date.now() };
    await S.saveLedger(ledger);
  }
  const reply = encode({ t: 'PA', cn: m.name, cp: m.pub, sp: msg.sp,
    s: await C.sign(m.privKey, signed.pairAccept(msg.sp, m.pub)) });
  return { ledger, reply };
}

/**
 * Scan the other side's proposal. Checks EVERYTHING independently before
 * showing it: signature, hash, link to my own last entry, and the rules.
 * Customer reviews shop proposals; shopkeeper reviews customer payment claims.
 */
export async function reviewProposal(msg) {
  const m = meOrThrow();
  need(msg.t === 'EP', 'wrong-code');
  const b = msg.b;
  const ledger = await S.getLedger(b && b.l);
  need(ledger, m.role === 'shop' ? 'no-ledger' : 'unknown-shop');
  need(ledger.mode === 'paired', 'wrong-mode');
  const fromCustomer = b.o === 'K';
  if (m.role === 'customer') need(!fromCustomer, 'own-code');
  else { need(fromCustomer, 'own-code'); need(b.t === Ch.T.PAYMENT, 'only-payment'); }
  need((await Ch.hashBody(b)) === msg.h, 'hash-mismatch');
  need(await C.verify(partnerPub(ledger, m.role), msg.h, msg.s), 'bad-signature');
  need(b.m === Ch.MODE.SIGNED, 'wrong-mode');
  const records = await S.getEntries(ledger.lid);
  const existing = records.find(r => r.seq === b.q);
  if (existing) {
    if (existing.hash === msg.h) return { status: 'already', ledger, body: b, hash: msg.h };
    throw new AppError('rewrite-attempt', { seq: b.q }); // someone tries to replace an approved entry
  }
  const head = await Ch.headOf(ledger.lid, records);
  need(b.q === head.seq + 1, 'out-of-order', { seq: head.seq + 1 });
  need(b.p === head.hash, 'chain-mismatch');
  const err = Ch.validateNew(records, b.t, b.a);
  need(!err, err);
  const balanceAfter = Ch.balanceOf([...records, { body: b }]);
  return { status: 'new', ledger, body: b, hash: msg.h, s: msg.s, balanceBefore: Ch.balanceOf(records), balanceAfter };
}

export async function approveProposal(review) {
  const m = signerFor(review.ledger);
  need(review.status === 'new', 'bad-state');
  const sig = await C.sign(m.privKey, review.hash);
  const lid = review.ledger.lid;
  const record = { lid, seq: review.body.q, body: review.body, hash: review.hash,
    ss: m.role === 'shop' ? sig : review.s,
    cs: m.role === 'shop' ? review.s : sig, savedAt: Date.now() };
  await S.appendEntry(record);
  // If I had my own proposal waiting for the same slot, it can no longer link: drop it.
  const own = await S.getPending(lid);
  if (own && own.body.q <= record.seq) await S.deletePending(lid);
  return encode({ t: 'EA', l: lid, q: record.seq, h: record.hash, s: sig });
}

export async function rejectProposal(review) {
  const m = signerFor(review.ledger);
  return encode({ t: 'ER', l: review.ledger.lid, q: review.body.q, h: review.hash,
    s: await C.sign(m.privKey, signed.reject(review.hash)) });
}

/** Re-show my approval QR for an entry (if the other side missed scanning it). */
export async function approvalQR(lid, seq) {
  const m = meOrThrow();
  const recs = await S.getEntries(lid);
  const r = seq ? recs.find(x => x.seq === seq) : recs[recs.length - 1];
  const sig = r && (m.role === 'shop' ? r.ss : r.cs);
  need(sig, 'no-entry');
  return encode({ t: 'EA', l: lid, q: r.seq, h: r.hash, s: sig });
}

export async function storePassport(msg) {
  const info = await verifyPassport(msg);
  need(info.valid, 'bad-signature');
  const id = (await C.sha256Hex(canonical(msg))).slice(0, 16);
  await S.savePassport({ id, msg, savedAt: Date.now() });
  return info;
}

export async function listPassports() {
  const list = await S.listPassports();
  return Promise.all(list.map(async p => ({ ...p, info: await verifyPassport(p.msg), qr: encode(p.msg) })));
}

/* =========================================================
   BOTH ROLES
   ========================================================= */

/** Dispute finder, step 1: QR listing fingerprints of my entries. */
export async function compareQR(lid) {
  const recs = await S.getEntries(lid);
  const f = await Ch.fingerprintList(recs);
  return encode({ t: 'HC', l: lid, from: f.from, list: f.list, count: f.count });
}

/** Dispute finder, step 2: compare the other phone's list with mine. */
export async function compareResult(msg) {
  need(msg.t === 'HC', 'wrong-code');
  const ledger = await S.getLedger(msg.l);
  need(ledger, 'no-ledger');
  const recs = await S.getEntries(msg.l);
  return { ledger, ...(await Ch.compareWith(recs, msg)) };
}

export async function verifyPassport(msg) {
  need(msg.t === 'PP', 'wrong-code');
  const { s, ...body } = msg;
  const valid = await C.verify(msg.sp, canonical(body), s);
  return { valid, shop: msg.sn, customer: msg.cn, entries: msg.k, credit: msg.cr, paid: msg.pd,
    date: msg.ts, shopKey: await C.keyFingerprint(msg.sp) };
}

/* =========================================================
   DEMO HELPERS (for judges: show tamper detection live)
   ========================================================= */
export async function demoTamper() {
  for (const l of await S.listLedgers()) {
    const recs = await S.getEntries(l.lid);
    const target = recs.find(r => r.body.t === Ch.T.CREDIT);
    if (target) {
      await S.setSecret('tamper', target);
      const forged = JSON.parse(JSON.stringify(target));
      forged.body.a += 300; // "I only owed 500, not 800"
      await S._demoOverwriteEntry(forged);
      return { lid: l.lid, seq: target.seq, from: target.body.a, to: forged.body.a };
    }
  }
  throw new AppError('nothing-to-tamper');
}

export async function demoUndoTamper() {
  const original = await S.getSecret('tamper');
  need(original, 'nothing-to-undo');
  await S._demoOverwriteEntry(original);
  await S.delSecret('tamper');
  return true;
}

export async function demoTamperActive() { return !!(await S.getSecret('tamper')); }
