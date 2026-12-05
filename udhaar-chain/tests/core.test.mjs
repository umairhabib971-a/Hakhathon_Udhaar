// Core engine tests — run with:  npm install && npm test
// Simulates TWO phones (shop + customer) in one process by switching database profiles.

import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { useProfile } from '../js/core/db.js';
import * as api from '../js/core/api.js';
import { normalizeText } from '../js/core/util.js';

const SHOP_PIN = '1234', CUST_PIN = '5678';
async function asShop() { api.lock(); useProfile('t-shop'); assert.ok(await api.unlock(SHOP_PIN)); }
async function asCust() { api.lock(); useProfile('t-cust'); assert.ok(await api.unlock(CUST_PIN)); }
const code = async (p) => api.decodeQR(await p);

let lid;

test('setup both phones', async () => {
  useProfile('t-shop');
  await api.setup({ role: 'shop', name: 'احمد کریانہ', pin: SHOP_PIN });
  useProfile('t-cust');
  await api.setup({ role: 'customer', name: 'علی', pin: CUST_PIN });
  api.lock();
  useProfile('t-shop');
  assert.equal(await api.unlock('0000'), false, 'wrong PIN rejected');
});

test('pairing by QR', async () => {
  await asShop();
  const offer = api.decodeQR(api.pairOffer());
  await asCust();
  const { reply } = await api.joinShop(offer);
  await asShop();
  const ledger = await api.acceptPairReply(api.decodeQR(reply));
  lid = ledger.lid;
  assert.equal(ledger.custName, 'علی');
});

async function roundTrip(type, amount, note) {
  await asShop();
  const p = await api.proposeEntry(lid, { type, amount, note });
  const ep = api.decodeQR(api.proposalQR(p));
  await asCust();
  const review = await api.reviewProposal(ep);
  assert.equal(review.status, 'new');
  const ea = api.decodeQR(await api.approveProposal(review));
  await asShop();
  const res = await api.applyApprovalOrRejection(ea);
  assert.equal(res.status, 'approved');
}

test('credit 500, payment 200, payment 100 → balance 200 on BOTH phones', async () => {
  await roundTrip('C', 500, 'آٹا، چینی');
  await roundTrip('P', 200);
  await roundTrip('P', 100);
  await asShop();
  const s = await api.ledgerView(lid);
  await asCust();
  const c = await api.ledgerView(lid);
  assert.equal(s.balance, 200);
  assert.equal(c.balance, 200);
  assert.ok(s.integrity.ok && c.integrity.ok);
  assert.equal(s.records.at(-1).hash, c.records.at(-1).hash);
});

test('overpayment is blocked', async () => {
  await asShop();
  await assert.rejects(api.proposeEntry(lid, { type: 'P', amount: 999 }), e => e.code === 'overpay');
});

test('rejected entry stays pending and is never added', async () => {
  await asShop();
  const p = await api.proposeEntry(lid, { type: 'C', amount: 50 });
  const ep = api.decodeQR(api.proposalQR(p));
  await asCust();
  const er = api.decodeQR(await api.rejectProposal(await api.reviewProposal(ep)));
  await asShop();
  const r = await api.applyApprovalOrRejection(er);
  assert.equal(r.status, 'rejected');
  const v = await api.ledgerView(lid);
  assert.equal(v.records.length, 3);
  assert.equal(v.pending.status, 'rejected');
  await api.cancelPending(lid);
});

test('customer refuses a forged proposal (bad signature)', async () => {
  await asShop();
  const p = await api.proposeEntry(lid, { type: 'C', amount: 70 });
  const ep = api.decodeQR(api.proposalQR(p));
  ep.b.a = 7000; // edited in transit
  await asCust();
  await assert.rejects(api.reviewProposal(ep), e => e.code === 'hash-mismatch');
  await asShop();
  await api.cancelPending(lid);
});

test('tamper is detected and the dispute finder points at the entry', async () => {
  await asShop();
  const t = await api.demoTamper();
  const v = await api.ledgerView(lid);
  assert.equal(v.integrity.ok, false);
  assert.equal(v.integrity.seq, t.seq);
  await asCust();
  const hc = api.decodeQR(await api.compareQR(lid));
  await asShop();
  const cmp = await api.compareResult(hc);
  assert.equal(cmp.status, 'differ');
  assert.equal(cmp.seq, 1);
  assert.equal(cmp.mine.a, 800);
  assert.equal(cmp.theirs.a, 500);
  await api.demoUndoTamper();
  assert.ok((await api.ledgerView(lid)).integrity.ok);
});

test('customer claims a payment, shop approves → both phones agree', async () => {
  await asCust();
  await assert.rejects(api.proposeEntry(lid, { type: 'C', amount: 10 }), e => e.code === 'only-payment');
  const p = await api.proposeEntry(lid, { type: 'P', amount: 50, note: 'نقد' });
  const ep = api.decodeQR(api.proposalQR(p));
  await asShop();
  const review = await api.reviewProposal(ep);
  assert.equal(review.balanceAfter, 150);
  const ea = api.decodeQR(await api.approveProposal(review));
  await asCust();
  assert.equal((await api.applyApprovalOrRejection(ea)).status, 'approved');
  const c = await api.ledgerView(lid);
  await asShop();
  const s = await api.ledgerView(lid);
  assert.equal(c.balance, 150); assert.equal(s.balance, 150);
  assert.ok(c.integrity.ok && s.integrity.ok);
});

test('customer payment claim can be rejected by the shop', async () => {
  await asCust();
  const ep = api.decodeQR(api.proposalQR(await api.proposeEntry(lid, { type: 'P', amount: 20 })));
  await asShop();
  const er = api.decodeQR(await api.rejectProposal(await api.reviewProposal(ep)));
  await asCust();
  assert.equal((await api.applyApprovalOrRejection(er)).status, 'rejected');
  assert.equal((await api.ledgerView(lid)).balance, 150);
  await api.cancelPending(lid);
});

test('both sides propose at once → approving one drops the stale one', async () => {
  await asCust();
  await api.proposeEntry(lid, { type: 'P', amount: 10 });
  await asShop();
  const ep = api.decodeQR(api.proposalQR(await api.proposeEntry(lid, { type: 'C', amount: 5 })));
  await asCust();
  const ea = api.decodeQR(await api.approveProposal(await api.reviewProposal(ep)));
  assert.equal((await api.ledgerView(lid)).pending, null);
  await asShop();
  await api.applyApprovalOrRejection(ea);
  await roundTrip('P', 5);
});

test('settle, passport, verify', async () => {
  await roundTrip('P', 150);
  await roundTrip('S', 0);
  await asShop();
  const pp = api.decodeQR(await api.makePassport(lid));
  await asCust();
  const info = await api.storePassport(pp);
  assert.ok(info.valid);
  assert.equal(info.paid, 505);
  pp.pd = 99999;
  assert.equal((await api.verifyPassport(pp)).valid, false);
});

test('Angootha Mode customer, slip check code', async () => {
  await asShop();
  const l = await api.addNoPhoneCustomer({ name: 'بشیر', phone: '0300-1234567' });
  const rec = await api.recordThumbEntry(l.lid, { type: 'C', amount: 350, photoBytes: new Uint8Array([1, 2, 3]) });
  assert.ok(rec.body.e, 'photo hash stored in entry');
  const found = await api.findByCheckCode(api.checkCode(rec.hash));
  assert.ok(found.contentOk && found.chainOk);
  const sms = await api.smsReceipt(l.lid, 1);
  assert.match(sms.text, /Rs 350/);
});

test('Urdu normalisation folds keyboard variants', () => {
  assert.equal(normalizeText('علي  كريانه'), normalizeText('علی کریانہ'));
});

test('backup restores with the same PIN', async () => {
  await asShop();
  const b = await api.exportBackup();
  await api.resetEverything();
  await assert.rejects(api.importBackup(b, '0000'));
  await api.importBackup(b, SHOP_PIN);
  assert.equal((await api.ledgerView(lid)).balance, 0);
});

test('a shopkeeper runs two shops, each with its own customers and its own key', async () => {
  await asShop();
  const first = api.me();
  const second = await api.addShop('احمد میڈیکل');
  assert.notEqual(second.pub, first.pub, 'each shop has its own key');
  await api.setActiveShop(second.id);
  assert.equal(api.me().name, 'احمد میڈیکل');
  // the SAME customer joins the second shop too
  const offer = api.decodeQR(api.pairOffer());
  await asCust();
  const { reply } = await api.joinShop(offer);
  await asShop();
  const l2 = await api.acceptPairReply(api.decodeQR(reply));
  assert.equal(l2.shopName, 'احمد میڈیکل');
  await api.addNoPhoneCustomer({ name: 'ثنا' });
  // entry in shop 2 is signed with shop 2's key and verifies on the customer phone
  const ep = api.decodeQR(api.proposalQR(await api.proposeEntry(l2.lid, { type: 'C', amount: 900 })));
  await asCust();
  const ea = api.decodeQR(await api.approveProposal(await api.reviewProposal(ep)));
  await asShop();
  await api.applyApprovalOrRejection(ea);
  const shops = await api.shopsOverview();
  assert.equal(shops.length, 2);
  assert.deepEqual(shops.map(s => s.customers), [2, 2]);
  assert.equal(shops[1].total, 900);
  assert.ok((await api.ledgerView(l2.lid)).integrity.ok);
  // the customer now sees two separate shops
  await asCust();
  const cv = await api.overview();
  assert.equal(cv.rows.length, 2);
  // shops survive locking: unlock again and they are still there
  await asShop();
  assert.equal(api.listShops().length, 2);
  assert.equal(api.me().shopId, second.id, 'active shop remembered');
  await api.setActiveShop('main');
});

test('Urdu voice: every word the app speaks has a bundled clip', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const { CLIP_TEXT } = await import('../js/ui/urdu-words.js');
  const list = JSON.parse(readFileSync(new URL('../audio/clips.json', import.meta.url))).clips;
  for (const tok of Object.keys(CLIP_TEXT)) {
    assert.ok(list.includes(tok), 'listed: ' + tok);
    assert.ok(existsSync(new URL('../audio/ur/' + tok + '.mp3', import.meta.url)), 'file: ' + tok);
  }
});
