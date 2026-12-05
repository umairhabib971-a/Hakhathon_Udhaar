// shop.js — shopkeeper screens.

import * as api from '../core/api.js';
import { h, toast, sheet } from './dom.js';
import { t, rs, num, dateStr, errorText } from './i18n.js';
import { sayEntry, sayBalance } from './audio.js';
import { qrView, scanQR } from './qr.js';
import { icon, avatar, keypad, thumbPad, capturePhoto, integrityBadge, balanceCard, entryRow, notesPicture, typeLabel } from './widgets.js';
import { page, go, state, scanAndHandle, compareSheet } from '../app.js';
import { isIOS } from '../core/util.js';
import { pendingBlock } from './common.js';

/* ---------- home ---------- */
export async function home() {
  const me = api.me();
  const ov = await api.overview();
  const shopCount = api.listShops().length;
  return page(me.name, { home: true },
    h('button', { class: 'shop-switch', 'data-test': 'shop-switch', onclick: shopsSheet },
      icon('shop'), h('span', { class: 'li-main' }, h('b', {}, me.name),
        h('span', { class: 'muted tiny' }, t('shops_n', { n: shopCount }), ' · ', t('shop_change'))), h('span', { class: 'chev' }, '▾')),
    balanceCard(t('home_receivable'), ov.total),
    h('div', { class: 'actions' },
      h('button', { class: 'action', 'data-test': 'add-customer', onclick: () => go('#/add') }, icon('plus'), t('add_customer')),
      h('button', { class: 'action', 'data-test': 'scan', onclick: scanAndHandle }, icon('scan'), t('scan')),
      h('button', { class: 'action', onclick: () => go('#/check') }, icon('slip'), t('check_slip'))),
    ov.rows.length ? customerList(ov.rows) : h('p', { class: 'empty' }, t('no_customers')));
}

/** Any number of customers per shop: list with count and live search. */
function customerList(rows) {
  const ul = h('ul', { class: 'list', 'data-test': 'customer-list' });
  const count = h('span', { class: 'muted', 'data-test': 'customer-count' });
  const draw = (q) => {
    const needle = (q || '').trim().toLowerCase();
    const shown = rows.filter(r => !needle || r.name.toLowerCase().includes(needle));
    count.textContent = t('customers_n', { n: rows.length });
    ul.replaceChildren(...shown.map(r => h('li', { class: 'list-item', 'data-test': 'customer', onclick: () => go('#/c/' + r.lid) },
      avatar(r.name),
      h('div', { class: 'li-main' }, h('b', {}, r.name),
        h('span', { class: 'muted tiny' }, r.mode === 'nophone' ? t('no_phone') : t('mode_sig'))),
      r.pending ? h('span', { class: 'dot', title: t('pending_waiting') }) : null,
      !r.ok ? icon('warn', 'warn-ic') : null,
      h('b', { class: 'li-amt' }, rs(r.balance)))));
    if (!shown.length) ul.append(h('li', { class: 'empty' }, t('no_match')));
  };
  draw('');
  return h('section', { class: 'customers' },
    h('div', { class: 'list-head' }, h('h3', {}, t('customers')), count),
    rows.length > 3 ? h('input', { class: 'input', type: 'search', 'data-test': 'search', placeholder: t('search'),
      oninput: e => draw(e.target.value) }) : null,
    ul,
    h('button', { class: 'btn wide', onclick: () => go('#/add') }, icon('plus'), t('add_another')));
}

/* ---------- several shops ---------- */
/** Switch between shops, see each shop's customers and total, or open a new shop. */
export async function shopsSheet() {
  const shops = await api.shopsOverview();
  const all = shops.reduce((a, x) => a + x.total, 0);
  const name = h('input', { class: 'input', maxlength: 40, 'data-test': 'new-shop-name', placeholder: t('new_shop_name') });
  const msg = h('p', { class: 'msg' });
  const s = sheet([
    h('h2', {}, t('shops')),
    h('p', { class: 'muted' }, t('all_shops_total'), ': ', h('b', {}, rs(all))),
    h('ul', { class: 'list' }, shops.map(x => h('li', { class: 'list-item' + (x.active ? ' current' : ''), 'data-test': 'shop-item',
      onclick: async () => { await api.setActiveShop(x.id); s.close(); go('#/'); } },
      avatar(x.name),
      h('div', { class: 'li-main' }, h('b', {}, x.name, x.active ? ' ✓' : ''),
        h('span', { class: 'muted tiny' }, t('customers_n', { n: x.customers }), ' · ', t('key_fp'), ' ', x.key)),
      h('b', { class: 'li-amt' }, rs(x.total))))),
    h('h3', {}, t('add_shop')),
    h('p', { class: 'muted tiny' }, t('add_shop_hint')),
    name, msg,
    h('button', { class: 'btn primary wide', 'data-test': 'add-shop', onclick: async () => {
      try {
        const shop = await api.addShop(name.value);
        await api.setActiveShop(shop.id);
        s.close(); toast(t('shop_added', { name: shop.name }), 'good'); go('#/');
      } catch (e) { msg.textContent = errorText(e); }
    } }, icon('plus'), t('add_shop')),
    h('button', { class: 'btn ghost wide', onclick: () => s.close() }, t('close')),
  ]);
}

/* ---------- add customer ---------- */
export function addCustomer() {
  return page(t('add_customer'), { back: '#/' },
    h('button', { class: 'choice wide', 'data-test': 'has-phone', onclick: () => go('#/add/pair') },
      icon('scan', 'choice-ic'), h('b', {}, t('has_phone')), h('span', {}, t('has_phone_desc'))),
    h('button', { class: 'choice wide', 'data-test': 'no-phone', onclick: () => go('#/add/nophone') },
      icon('thumb', 'choice-ic'), h('b', {}, t('no_phone')), h('span', {}, t('no_phone_desc'))));
}

export function addPair() {
  return page(t('add_customer'), { back: '#/add' },
    qrView(api.pairOffer(), t('pair_show_title')),
    h('p', { class: 'muted tiny center' }, t('pair_reuse_hint')),
    h('p', { class: 'step' }, num('2. '), t('pair_step2')),
    h('button', { class: 'btn primary wide', 'data-test': 'scan-reply', onclick: scanAndHandle }, icon('scan'), t('scan_reply')));
}

export function addNoPhone() {
  const name = h('input', { class: 'input', maxlength: 40, 'data-test': 'cust-name' });
  const phone = h('input', { class: 'input', type: 'tel', inputmode: 'tel', maxlength: 16, dir: 'ltr' });
  return page(t('add_customer'), { back: '#/add' },
    h('label', {}, t('customer_name')), name,
    h('label', {}, t('phone_optional')), phone,
    h('button', { class: 'btn primary wide', 'data-test': 'save-customer', onclick: async () => {
      try { const l = await api.addNoPhoneCustomer({ name: name.value, phone: phone.value }); go('#/c/' + l.lid); }
      catch (e) { toast(errorText(e), 'bad'); }
    } }, t('save')));
}

/* ---------- one customer's ledger ---------- */
export async function ledgerScreen(lid) {
  const v = await api.ledgerView(lid);
  const l = v.ledger;
  const last = v.records[v.records.length - 1];
  const canSettle = v.balance === 0 && v.records.length && last.body.t !== 'S';
  const settled = v.balance === 0 && v.records.length;
  const locked = !!v.pending;

  let running = 0;
  const withBal = v.records.map(r => {
    running += r.body.t === 'C' || r.body.t === 'X' ? r.body.a : r.body.t === 'P' ? -r.body.a : 0;
    return [r, running];
  });

  return page(l.custName, { back: '#/' },
    v.pending ? pendingBlock(v) : null,
    integrityBadge(v.integrity),
    balanceCard(t('owes_you', { name: l.custName }), v.balance),
    h('div', { class: 'big-actions' },
      h('button', { class: 'big-btn type-C', disabled: locked, 'data-test': 'new-C', onclick: () => go(`#/c/${lid}/new/C`) }, icon('C'), t('credit')),
      h('button', { class: 'big-btn type-P', disabled: locked || v.balance <= 0, 'data-test': 'new-P', onclick: () => go(`#/c/${lid}/new/P`) }, icon('P'), t('payment'))),
    h('div', { class: 'actions' },
      h('button', { class: 'action', disabled: locked || !v.records.length, onclick: () => go(`#/c/${lid}/new/X`) }, icon('X'), t('correction')),
      canSettle ? h('button', { class: 'action', disabled: locked, 'data-test': 'new-S', onclick: () => go(`#/c/${lid}/new/S`) }, icon('S'), t('settle')) : null,
      h('button', { class: 'action', onclick: () => sayBalance(l.custName, v.balance) }, icon('speak'), t('read_aloud')),
      l.mode === 'paired' ? h('button', { class: 'action', 'data-test': 'compare', onclick: () => compareSheet(lid) }, icon('compare'), t('compare')) : null,
      settled ? h('button', { class: 'action', 'data-test': 'passport', onclick: () => passportSheet(lid, l.custName) }, icon('passport'), t('passport_make')) : null),
    h('h3', {}, t('history')),
    v.records.length
      ? h('ul', { class: 'entries' }, withBal.slice().reverse().map(([r, bal]) =>
        entryRow(r, { balanceAfter: bal, onClick: () => entrySheet(l, r, bal) })))
      : h('p', { class: 'empty' }, t('no_entries')));
}

async function entrySheet(ledger, rec, bal) {
  const photo = rec.body.e ? await api.getBlob(rec.body.e) : null;
  const s = sheet([
    h('h2', {}, typeLabel(rec.body.t), ' ', num('#' + rec.seq)),
    h('div', { class: 'big-amount' }, rec.body.t === 'S' ? t('settled_zero') : rs(rec.body.a)),
    rec.body.n ? h('p', {}, rec.body.n) : null,
    h('p', { class: 'muted' }, dateStr(rec.body.ts), ' · ', t('balance'), ' ', rs(bal)),
    h('p', {}, rec.body.m === 'thumb' ? t('mode_thumb') : t('mode_sig')),
    h('div', { class: 'code-box' }, h('span', { class: 'muted' }, t('check_code')), h('b', { dir: 'ltr' }, api.checkCode(rec.hash))),
    photo ? h('img', { class: 'evidence', alt: t('evidence_photo'), src: URL.createObjectURL(new Blob([photo], { type: 'image/jpeg' })) }) : null,
    ledger.mode === 'nophone' ? h('button', { class: 'btn wide', onclick: () => { s.close(); go(`#/slip/${ledger.lid}/${rec.seq}`); } }, icon('slip'), t('slip_title')) : null,
    h('button', { class: 'btn ghost wide', onclick: () => s.close() }, t('close')),
  ]);
}

async function passportSheet(lid, name) {
  try {
    const qr = await api.makePassport(lid);
    const s = sheet([h('h2', {}, t('passport_make')), h('p', {}, t('passport_desc', { name })), qrView(qr),
      h('button', { class: 'btn wide', onclick: () => s.close() }, t('close'))]);
  } catch (e) { toast(errorText(e), 'bad'); }
}

/* ---------- new entry: amount → review → confirm ---------- */
export async function newEntry(lid, type) {
  const v = await api.ledgerView(lid);
  const l = v.ledger;
  if (v.pending) { go('#/c/' + lid); return h('div'); }
  const container = h('div');
  const draft = { type, amount: 0, note: '', ref: undefined };

  function amountStep() {
    const msg = h('p', { class: 'msg' });
    const kp = keypad({ talk: state.settings.talk });
    const note = h('input', { class: 'input', maxlength: 60, 'data-test': 'note', placeholder: t('note_optional') });
    let sign = 1;
    let refSel = null, signRow = null;
    if (type === 'X') {
      refSel = h('select', { class: 'input' }, v.records.filter(r => r.body.t !== 'S').map(r =>
        h('option', { value: r.seq }, num('#' + r.seq) + ' · ' + typeLabel(r.body.t) + ' ' + rs(r.body.a))));
      signRow = h('div', { class: 'seg' },
        h('button', { class: 'seg-btn on', onclick: e => { sign = 1; setOn(e); } }, t('plus')),
        h('button', { class: 'seg-btn', onclick: e => { sign = -1; setOn(e); } }, t('minus')));
    }
    function setOn(e) { e.currentTarget.parentNode.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b === e.currentTarget)); }
    const next = async () => {
      draft.amount = type === 'S' ? 0 : kp.value * (type === 'X' ? sign : 1);
      draft.note = note.value;
      draft.ref = refSel ? Number(refSel.value) : undefined;
      try { draft.check = await api.checkNew(lid, type, draft.amount); reviewStep(); }
      catch (e) { msg.textContent = errorText(e); }
    };
    if (type === 'S') {
      container.replaceChildren(page(t('settle'), { back: '#/c/' + lid },
        h('p', { class: 'lead' }, t('settle_q')), msg,
        h('button', { class: 'btn primary wide', 'data-test': 'next', onclick: next }, t('next'))));
      return;
    }
    container.replaceChildren(page(typeLabel(type) + ' — ' + l.custName, { back: '#/c/' + lid },
      h('div', { class: 'type-head type-' + type }, icon(type), typeLabel(type)),
      type === 'X' ? [h('label', {}, t('correction_ref')), refSel, signRow] : null,
      kp.el,
      note,
      msg,
      h('button', { class: 'btn primary wide', 'data-test': 'next', onclick: next }, t('next'))));
  }

  function reviewStep() {
    const card = h('section', { class: 'review type-' + type },
      h('div', { class: 'review-who' }, avatar(l.custName), h('b', {}, l.custName)),
      h('div', { class: 'type-head type-' + type }, icon(type), typeLabel(type)),
      type !== 'S' ? h('div', { class: 'big-amount' }, rs(draft.amount)) : null,
      notesPicture(draft.amount),
      draft.note ? h('p', {}, draft.note) : null,
      draft.ref ? h('p', { class: 'muted' }, t('correction_ref'), ' ', num('#' + draft.ref)) : null,
      h('p', { class: 'new-bal' }, t('new_balance', { n: rs(draft.check.after) })));
    sayEntry(l.custName, type, draft.amount);
    const speakBtn = h('button', { class: 'btn wide', onclick: () => sayEntry(l.custName, type, draft.amount) }, icon('speak'), t('read_aloud'));

    if (l.mode === 'paired') {
      container.replaceChildren(page(t('review'), { back: '#/c/' + lid }, card, speakBtn,
        h('button', { class: 'btn primary wide', 'data-test': 'sign', onclick: async (e) => {
          e.currentTarget.disabled = true;
          try { await api.proposeEntry(lid, draft); go('#/c/' + lid); }
          catch (err) { toast(errorText(err), 'bad'); e.currentTarget.disabled = false; }
        } }, t('sign_show')),
        h('button', { class: 'btn ghost wide', onclick: amountStep }, t('back'))));
    } else {
      const pad = thumbPad();
      container.replaceChildren(page(t('review'), { back: '#/c/' + lid }, card, speakBtn,
        h('p', { class: 'lead center' }, t('thumb_title')), pad.el,
        h('button', { class: 'btn ghost wide', onclick: amountStep }, t('back'))));
      pad.done.then(photoStep);
    }
  }

  function photoStep() {
    let photo = null;
    const status = h('p', { class: 'muted center' });
    const save = async () => {
      try {
        const rec = await api.recordThumbEntry(lid, { ...draft, photoBytes: photo });
        go(`#/slip/${lid}/${rec.seq}`);
      } catch (e) { toast(errorText(e), 'bad'); }
    };
    container.replaceChildren(page(t('review'), { back: '#/c/' + lid },
      h('div', { class: 'alert good big' }, icon('ok'), t('thumb_done')),
      h('p', { class: 'lead' }, t('photo_title')),
      h('button', { class: 'btn wide', onclick: async () => {
        photo = await capturePhoto();
        if (photo) { status.textContent = t('photo_added') + ' (' + Math.round(photo.length / 1024) + ' KB)'; await save(); }
      } }, icon('camera'), t('photo_take')),
      status,
      h('button', { class: 'btn primary wide', 'data-test': 'photo-skip', onclick: save }, t('photo_skip'))));
  }

  amountStep();
  return container;
}

/* ---------- paper slip + SMS ---------- */
export async function slipScreen(lid, seqStr) {
  const seq = Number(seqStr);
  const v = await api.ledgerView(lid);
  const rec = v.records.find(r => r.seq === seq);
  if (!rec) { go('#/c/' + lid); return h('div'); }
  let bal = 0;
  for (const r of v.records.filter(x => x.seq <= seq)) bal += r.body.t === 'P' ? -r.body.a : (r.body.t === 'S' ? 0 : r.body.a);
  const phone = h('input', { class: 'input', type: 'tel', dir: 'ltr', value: v.ledger.phone || '', placeholder: t('phone_needed') });
  return page(t('slip_title'), { back: '#/c/' + lid },
    h('section', { class: 'slip', 'data-test': 'slip' },
      h('div', { class: 'slip-head' }, v.ledger.shopName),
      h('div', {}, v.ledger.custName, ' · ', dateStr(rec.body.ts)),
      h('div', { class: 'type-head type-' + rec.body.t }, icon(rec.body.t), typeLabel(rec.body.t), ' ', rec.body.t !== 'S' ? rs(rec.body.a) : ''),
      h('div', {}, t('balance'), ': ', h('b', {}, rs(bal))),
      h('div', { class: 'code-box' }, h('span', { class: 'muted' }, t('check_code')), h('b', { dir: 'ltr', 'data-test': 'check-code' }, api.checkCode(rec.hash))),
      h('p', { class: 'muted tiny' }, t('slip_hint'))),
    h('button', { class: 'btn wide', onclick: () => sayEntry(v.ledger.custName, rec.body.t, rec.body.a, false) }, icon('speak'), t('read_aloud')),
    phone,
    h('button', { class: 'btn wide', onclick: async () => {
      const sms = await api.smsReceipt(lid, seq);
      const to = phone.value.replace(/[^\d+]/g, '') || sms.phone;
      location.href = `sms:${to}${isIOS() ? '&' : '?'}body=${encodeURIComponent(sms.text)}`;
    } }, icon('sms'), t('sms_send')),
    h('button', { class: 'btn primary wide', onclick: () => go('#/c/' + lid) }, t('done')));
}

/* ---------- check an old slip ---------- */
export function checkSlip() {
  const code = h('input', { class: 'input code-input', maxlength: 6, dir: 'ltr', autocapitalize: 'characters', 'data-test': 'code' });
  const out = h('div');
  return page(t('check_title'), { back: '#/' },
    h('label', {}, t('check_enter')), code,
    h('button', { class: 'btn primary wide', 'data-test': 'check', onclick: async () => {
      try {
        const r = await api.findByCheckCode(code.value);
        if (!r) return out.replaceChildren(h('div', { class: 'alert bad big' }, t('check_none')));
        const ok = r.contentOk && r.chainOk;
        out.replaceChildren(h('section', { class: 'card' },
          h('div', { class: 'alert big ' + (ok ? 'good' : 'bad'), 'data-test': 'check-result' }, icon(ok ? 'ok' : 'warn'), ok ? t('check_ok') : t('check_bad')),
          h('p', {}, h('b', {}, r.ledger.custName), ' · ', num('#' + r.record.seq), ' · ', dateStr(r.record.body.ts)),
          h('p', {}, typeLabel(r.record.body.t), ' ', rs(r.record.body.a)),
          h('p', {}, t('check_balance_then'), ': ', rs(r.balanceThen), ' · ', t('check_balance_now'), ': ', rs(r.balanceNow))));
      } catch (e) { out.replaceChildren(h('div', { class: 'alert bad' }, errorText(e))); }
    } }, t('check_btn')),
    out);
}
