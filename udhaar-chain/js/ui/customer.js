// customer.js — customer screens. Everything here works in airplane mode:
// the customer's phone keeps its own signed copy of every ledger.
// The customer can also start a PAYMENT claim ("I paid"), which the shop approves.

import * as api from '../core/api.js';
import { h, toast, sheet } from './dom.js';
import { t, rs, num, errorText } from './i18n.js';
import { sayEntry, sayBalance } from './audio.js';
import { qrView } from './qr.js';
import { icon, avatar, keypad, integrityBadge, balanceCard, entryRow, notesPicture, typeLabel } from './widgets.js';
import { page, go, state, scanAndHandle, compareSheet, passportCard } from '../app.js';
import { pendingBlock } from './common.js';

export async function home() {
  const me = api.me();
  const ov = await api.overview();
  return page(me.name, { home: true },
    balanceCard(t('home_owed'), ov.total),
    h('div', { class: 'actions' },
      h('button', { class: 'action', 'data-test': 'join', onclick: scanAndHandle }, icon('plus'), t('join_shop')),
      h('button', { class: 'action', 'data-test': 'scan', onclick: scanAndHandle }, icon('scan'), t('scan'))),
    ov.rows.length
      ? h('ul', { class: 'list' }, ov.rows.map(r => h('li', { class: 'list-item', 'data-test': 'shop', onclick: () => go('#/s/' + r.lid) },
        avatar(r.name),
        h('div', { class: 'li-main' }, h('b', {}, r.name), h('span', { class: 'muted tiny' }, num(r.count + ' #'))),
        r.pending ? h('span', { class: 'dot', title: t('pending_waiting_shop') }) : null,
        !r.ok ? icon('warn', 'warn-ic') : null,
        h('b', { class: 'li-amt' }, rs(r.balance)))))
      : h('p', { class: 'empty' }, t('no_shops')));
}

export async function ledgerScreen(lid) {
  const v = await api.ledgerView(lid);
  const l = v.ledger;
  let running = 0;
  const withBal = v.records.map(r => {
    running += r.body.t === 'C' || r.body.t === 'X' ? r.body.a : r.body.t === 'P' ? -r.body.a : 0;
    return [r, running];
  });
  return page(l.shopName, { back: '#/' },
    v.pending ? pendingBlock(v) : null,
    integrityBadge(v.integrity),
    balanceCard(t('you_owe', { name: l.shopName }), v.balance),
    h('button', { class: 'big-btn type-P wide-btn', 'data-test': 'i-paid', disabled: !!v.pending || v.balance <= 0,
      onclick: () => go(`#/s/${lid}/pay`) }, icon('P'), t('i_paid')),
    h('div', { class: 'actions' },
      h('button', { class: 'action', onclick: () => sayBalance(l.shopName, v.balance) }, icon('speak'), t('read_aloud')),
      v.records.length ? h('button', { class: 'action', onclick: async () => {
        try {
          const qr = await api.approvalQR(lid);
          const s = sheet([qrView(qr, t('approve_show')), h('button', { class: 'btn wide', onclick: () => s.close() }, t('close'))]);
        } catch (e) { toast(errorText(e), 'bad'); }
      } }, icon('up'), t('show_last_approval')) : null,
      h('button', { class: 'action', 'data-test': 'compare', onclick: () => compareSheet(lid) }, icon('compare'), t('compare'))),
    h('h3', {}, t('history')),
    v.records.length
      ? h('ul', { class: 'entries' }, withBal.slice().reverse().map(([r, bal]) => entryRow(r, { balanceAfter: bal })))
      : h('p', { class: 'empty' }, t('no_entries')));
}

/** "I paid": the customer records a cash payment and asks the shop to approve it. */
export async function payScreen(lid) {
  const v = await api.ledgerView(lid);
  const l = v.ledger;
  if (v.pending) { go('#/s/' + lid); return h('div'); }
  const container = h('div');
  let amount = 0, noteText = '';

  function amountStep() {
    const msg = h('p', { class: 'msg' });
    const kp = keypad({ talk: state.settings.talk });
    if (amount) kp.set(amount);
    const note = h('input', { class: 'input', maxlength: 60, 'data-test': 'note', placeholder: t('note_optional'), value: noteText });
    container.replaceChildren(page(t('i_paid') + ' — ' + l.shopName, { back: '#/s/' + lid },
      h('p', { class: 'muted' }, t('i_paid_desc')),
      h('div', { class: 'type-head type-P' }, icon('P'), t('payment')),
      h('p', { class: 'muted center' }, t('balance'), ' ', rs(v.balance)),
      kp.el, note, msg,
      h('button', { class: 'btn primary wide', 'data-test': 'next', onclick: async () => {
        amount = kp.value; noteText = note.value;
        try { const c = await api.checkNew(lid, 'P', amount); reviewStep(c.after); }
        catch (e) { msg.textContent = errorText(e); }
      } }, t('next'))));
  }

  function reviewStep(after) {
    sayEntry(l.shopName, 'P', amount);
    container.replaceChildren(page(t('review'), { back: '#/s/' + lid },
      h('section', { class: 'review type-P' },
        h('div', { class: 'review-who' }, avatar(l.shopName), h('b', {}, l.shopName)),
        h('div', { class: 'type-head type-P' }, icon('P'), t('payment')),
        h('div', { class: 'big-amount' }, rs(amount)),
        notesPicture(amount),
        noteText ? h('p', {}, noteText) : null,
        h('p', { class: 'new-bal' }, t('new_balance', { n: rs(after) }))),
      h('button', { class: 'btn wide', onclick: () => sayEntry(l.shopName, 'P', amount) }, icon('speak'), t('read_aloud')),
      h('button', { class: 'btn primary wide', 'data-test': 'sign', onclick: async (e) => {
        e.currentTarget.disabled = true;
        try { await api.proposeEntry(lid, { type: 'P', amount, note: noteText }); go('#/s/' + lid); }
        catch (err) { toast(errorText(err), 'bad'); e.currentTarget.disabled = false; }
      } }, t('sign_show')),
      h('button', { class: 'btn ghost wide', onclick: amountStep }, t('back'))));
  }

  amountStep();
  return container;
}

export async function passportsScreen() {
  const list = await api.listPassports();
  return page(t('passports'), { back: '#/' },
    list.length
      ? list.map(p => h('div', { class: 'card' }, passportCard(p.info),
        h('button', { class: 'btn wide', onclick: () => {
          const s = sheet([qrView(p.qr, t('passport_show')), h('button', { class: 'btn wide', onclick: () => s.close() }, t('close'))]);
        } }, icon('scan'), t('passport_show'))))
      : h('p', { class: 'empty' }, t('passport_none')));
}
