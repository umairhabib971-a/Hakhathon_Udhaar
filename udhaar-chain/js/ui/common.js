// common.js — screens used by BOTH roles:
//  • reviewScreen: approve/reject the other side's proposal
//      (customer reviews the shop's entries; shop reviews a customer's payment claim)
//  • replyScreen: show my approval / pairing reply QR
//  • pendingBlock: my own proposal waiting for the other side

import * as api from '../core/api.js';
import { h, toast } from './dom.js';
import { t, rs, num, errorText } from './i18n.js';
import { sayEntry } from './audio.js';
import { qrView } from './qr.js';
import { icon, avatar, notesPicture, typeLabel } from './widgets.js';
import { page, go, state, scanAndHandle } from '../app.js';

const isShop = () => api.me().role === 'shop';
export const ledgerHash = (lid) => (isShop() ? '#/c/' : '#/s/') + lid;
const partnerOf = (ledger) => (isShop() ? ledger.custName : ledger.shopName);

export function reviewScreen() {
  const r = state.review;
  if (!r) { go('#/'); return h('div'); }
  const b = r.body;
  const who = partnerOf(r.ledger);
  sayEntry(who, b.t, b.a);
  const act = async (fn) => {
    try {
      const qr = await fn(r);
      state.reply = { lid: r.ledger.lid, qr, title: t(isShop() ? 'approve_show_cust' : 'approve_show') };
      state.review = null;
      go('#/reply');
    } catch (e) { toast(errorText(e), 'bad'); }
  };
  return page(t(isShop() ? 'review_title_shop' : 'review_title'), { back: '#/' },
    isShop() ? h('div', { class: 'alert' }, icon('warn'), t('review_shop_hint')) : null,
    h('section', { class: 'review type-' + b.t, 'data-test': 'review' },
      h('div', { class: 'review-who' }, avatar(who), h('b', {}, who)),
      h('div', { class: 'type-head type-' + b.t }, icon(b.t), typeLabel(b.t)),
      b.t !== 'S' ? h('div', { class: 'big-amount' }, rs(b.a)) : null,
      notesPicture(b.a),
      b.n ? h('p', {}, b.n) : null,
      h('p', { class: 'muted' }, num('#' + b.q)),
      h('p', { class: 'new-bal' }, t('balance'), ' ', rs(r.balanceBefore), ' → ', h('b', {}, rs(r.balanceAfter)))),
    h('button', { class: 'btn wide', onclick: () => sayEntry(who, b.t, b.a) }, icon('speak'), t('read_aloud')),
    h('div', { class: 'big-actions' },
      h('button', { class: 'big-btn approve', 'data-test': 'approve', onclick: () => act(api.approveProposal) }, icon('up'), t('approve')),
      h('button', { class: 'big-btn reject', 'data-test': 'reject', onclick: () => act(api.rejectProposal) }, icon('no'), t('reject'))));
}

export function replyScreen() {
  const r = state.reply;
  if (!r) { go('#/'); return h('div'); }
  return page(r.title, { back: '#/' },
    h('div', { 'data-test': 'reply' }, qrView(r.qr, r.title)),
    h('button', { class: 'btn primary wide', onclick: () => { state.reply = null; go(ledgerHash(r.lid)); } }, t('done')));
}

/** My proposal waiting for the other side's approval. */
export function pendingBlock(v) {
  const p = v.pending;
  const b = p.body;
  const shop = isShop();
  const lid = v.ledger.lid;
  const summary = h('div', { class: 'pending-sum' }, icon(b.t), ' ', typeLabel(b.t), ' ', b.t !== 'S' ? rs(b.a) : '');
  if (p.status === 'rejected') {
    return h('section', { class: 'card alert bad', 'data-test': 'pending-rejected' },
      h('b', {}, t(shop ? 'pending_rejected' : 'pending_rejected_shop')), summary,
      h('button', { class: 'btn wide', onclick: async () => { await api.cancelPending(lid); go(ledgerHash(lid)); } }, t('discard')));
  }
  return h('section', { class: 'card pending', 'data-test': 'pending' },
    h('h3', {}, t(shop ? 'pending_waiting' : 'pending_waiting_shop')), summary,
    qrView(api.proposalQR(p), t(shop ? 'show_to_customer' : 'show_to_shop')),
    h('button', { class: 'btn primary wide', 'data-test': 'scan-approval', onclick: scanAndHandle }, icon('scan'), t(shop ? 'scan_approval' : 'scan_shop_approval')),
    h('button', { class: 'btn ghost wide', onclick: async () => { await api.cancelPending(lid); go(ledgerHash(lid)); } }, t('cancel')));
}
