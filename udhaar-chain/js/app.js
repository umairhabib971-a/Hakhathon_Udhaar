// app.js — boot, router, lock screen, shared screens (settings, scan handler,
// compare, passport). Role-specific screens live in js/ui/shop.js and
// js/ui/customer.js. The UI talks to the data layer ONLY through js/core/api.js.

import * as api from './core/api.js';
import * as accounts from './core/accounts.js';
import { h, mount, toast, sheet, confirmBox, downloadFile } from './ui/dom.js';
import { t, setLang, setNumerals, errorText, rs, dateStr, getLang } from './ui/i18n.js';
import { setAudioEnabled, stop as stopAudio, sayEntry, urduVoiceSource } from './ui/audio.js';
import { qrView, scanQR, setScanLowPower } from './ui/qr.js';
import { icon, typeLabel } from './ui/widgets.js';
import * as shop from './ui/shop.js';
import * as customer from './ui/customer.js';
import * as common from './ui/common.js';

/* ---------- which account this tab opens (?profile=… or the last one used) ---------- */
accounts.boot();

/* ---------- shared state between screens ---------- */
export const state = { review: null, reply: null, settings: null };

export function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

/* ---------- page frame ---------- */
export function page(title, { back } = {}, ...content) {
  const m = api.me();
  const header = h('header', { class: 'topbar' },
    back ? h('button', { class: 'icon-btn flip', 'aria-label': t('back'), onclick: () => go(back) }, icon('back')) : icon(m && m.role === 'shop' ? 'shop' : 'user', 'brand-ic'),
    h('h1', {}, title),
    document.body.classList.contains('power') ? h('span', { class: 'pill' }, t('power_badge')) : null,
    m ? h('button', { class: 'icon-btn', 'aria-label': t('lock'), onclick: () => { api.lock(); go('#/'); } }, icon('lock')) : null);
  return h('div', { class: 'page has-nav' }, header, h('main', {}, content), m ? navBar(m.role) : null);
}

/** Bottom navigation bar: big icon + word, reachable with one thumb. */
function navBar(role) {
  const hash = location.hash || '#/';
  const items = role === 'shop'
    ? [['home', 'shop', t('nav_home'), '#/'], ['scan', 'scan', t('nav_scan'), null], ['check', 'slip', t('nav_check'), '#/check'], ['settings', 'gear', t('nav_settings'), '#/settings']]
    : [['home', 'user', t('nav_home'), '#/'], ['scan', 'scan', t('nav_scan'), null], ['passports', 'passport', t('nav_passports'), '#/passports'], ['settings', 'gear', t('nav_settings'), '#/settings']];
  const active = hash.startsWith('#/check') ? 'check' : hash.startsWith('#/passports') ? 'passports'
    : hash.startsWith('#/settings') ? 'settings' : 'home';
  return h('nav', { class: 'navbar', 'aria-label': 'Main' },
    items.map(([key, ic, label, target]) => h('button', {
      class: 'nav-item' + (key === active ? ' on' : ''), 'data-nav': key, 'aria-current': key === active ? 'page' : null,
      onclick: () => (target ? go(target) : scanAndHandle()) }, icon(ic), h('span', {}, label))));
}

/* ---------- settings → UI ---------- */
let batteryRef = null;
async function applySettings() {
  const s = await api.getSettings();
  state.settings = s;
  setLang(s.lang);
  setNumerals(s.numerals);
  setAudioEnabled(true);
  let power = s.power === 'on';
  if (s.power === 'auto' && navigator.getBattery) {
    try {
      batteryRef = batteryRef || await navigator.getBattery();
      power = batteryRef.level <= 0.2 && !batteryRef.charging;
      batteryRef.onlevelchange = batteryRef.onchargingchange = () => applySettings().then(render);
    } catch { /* Battery API not available (e.g. iPhone) — manual switch still works */ }
  }
  document.body.classList.toggle('power', power);
  setScanLowPower(power);
}

/* ---------- router ---------- */
const routes = [
  [/^#\/settings$/, settingsScreen],
  // shopkeeper
  [/^#\/add$/, shop.addCustomer, 'shop'],
  [/^#\/add\/pair$/, shop.addPair, 'shop'],
  [/^#\/add\/nophone$/, shop.addNoPhone, 'shop'],
  [/^#\/c\/(\w+)$/, shop.ledgerScreen, 'shop'],
  [/^#\/c\/(\w+)\/new\/([CPXS])$/, shop.newEntry, 'shop'],
  [/^#\/slip\/(\w+)\/(\d+)$/, shop.slipScreen, 'shop'],
  [/^#\/check$/, shop.checkSlip, 'shop'],
  // customer
  [/^#\/s\/(\w+)$/, customer.ledgerScreen, 'customer'],
  [/^#\/s\/(\w+)\/pay$/, customer.payScreen, 'customer'],
  // both roles
  [/^#\/review$/, common.reviewScreen],
  [/^#\/reply$/, common.replyScreen],
  [/^#\/passports$/, customer.passportsScreen, 'customer'],
];

let rendering = false, again = false;
export async function render() {
  if (rendering) { again = true; return; }
  rendering = true;
  try {
    stopAudio();
    await applySettings();
    const info = await api.identityInfo();
    if (!info) return mount(welcomeScreen());
    if (!api.me()) return mount(lockScreen());
    const hash = location.hash || '#/';
    for (const [re, fn, role] of routes) {
      const m = hash.match(re);
      if (m && (!role || role === info.role)) return mount(await fn(...m.slice(1)));
    }
    mount(await (info.role === 'shop' ? shop.home() : customer.home()));
  } catch (e) {
    toast(errorText(e), 'bad');
    if (e && e.code === 'no-ledger') location.hash = '#/';
  } finally {
    rendering = false;
    if (again) { again = false; render(); }
  }
}

/* ---------- first launch ---------- */
function welcomeScreen() {
  let role = 'shop';
  const langRow = h('div', { class: 'seg' },
    ['ur', 'en'].map(l => h('button', { class: 'seg-btn' + (getLang() === l ? ' on' : ''),
      onclick: async () => { await api.saveSettings({ lang: l }); render(); } }, l === 'ur' ? 'اردو' : 'English')));
  const nameLabel = h('label', { for: 'nm' }, t('shop_name'));
  const roleCard = (r, ic, title, desc) => h('button', {
    class: 'choice' + (r === role ? ' on' : ''), 'data-role': r, type: 'button',
    onclick: (e) => {
      role = r;
      e.currentTarget.parentNode.querySelectorAll('.choice').forEach(c => c.classList.toggle('on', c.dataset.role === r));
      nameLabel.textContent = t(r === 'shop' ? 'shop_name' : 'your_name');
    } }, icon(ic, 'choice-ic'), h('b', {}, title), h('span', {}, desc));
  const name = h('input', { id: 'nm', class: 'input', maxlength: 40, autocomplete: 'off' });
  const pin1 = h('input', { class: 'input', type: 'password', inputmode: 'numeric', maxlength: 6, autocomplete: 'new-password', 'data-test': 'pin1' });
  const pin2 = h('input', { class: 'input', type: 'password', inputmode: 'numeric', maxlength: 6, autocomplete: 'new-password', 'data-test': 'pin2' });
  const msg = h('p', { class: 'msg' });
  const btn = h('button', { class: 'btn primary wide', 'data-test': 'create', onclick: async () => {
    if (!name.value.trim()) return (msg.textContent = t('err_name-required'));
    if (!/^\d{4,6}$/.test(pin1.value)) return (msg.textContent = t('pin_short'));
    if (pin1.value !== pin2.value) return (msg.textContent = t('pins_differ'));
    btn.disabled = true; msg.textContent = t('creating');
    try { await api.setup({ role, name: name.value, pin: pin1.value }); go('#/'); }
    catch (e) { btn.disabled = false; msg.textContent = errorText(e); }
  } }, t('create'));
  return h('div', { class: 'page welcome' },
    h('div', { class: 'hero' }, h('div', { class: 'logo' }, '⛓'), h('h1', {}, t('app_name')), h('p', {}, t('tagline'))),
    h('main', {},
      h('label', {}, t('choose_lang')), langRow,
      h('label', {}, t('choose_role')),
      h('div', { class: 'choices' },
        roleCard('shop', 'shop', t('role_shop'), t('role_shop_desc')),
        roleCard('customer', 'user', t('role_customer'), t('role_customer_desc'))),
      nameLabel, name,
      h('label', {}, t('pin')), pin1,
      h('label', {}, t('pin_again')), pin2,
      h('p', { class: 'muted tiny' }, t('pin_hint')),
      msg, btn,
      otherAccountsLink()));
}

function otherAccountsLink() {
  const holder = h('div');
  accounts.list().then(list => {
    if (list.length) holder.replaceChildren(h('button', { class: 'btn ghost wide', 'data-test': 'switch-account', onclick: accountsSheet }, icon('user'), t('acc_switch')));
  });
  return holder;
}

/** List of accounts on this device (role + key + date; names stay encrypted). */
export async function accountsSheet() {
  const list = await accounts.list();
  const s = sheet([
    h('h2', {}, t('acc_title')),
    h('p', { class: 'muted tiny' }, t('acc_hint')),
    h('ul', { class: 'list' }, list.map(a => h('li', { class: 'list-item' + (a.current ? ' current' : ''), 'data-test': 'account',
      onclick: () => { s.close(); accounts.switchTo(a.id); } },
      icon(a.role === 'shop' ? 'shop' : 'user', 'acc-ic'),
      h('div', { class: 'li-main' },
        h('b', {}, t(a.role === 'shop' ? 'role_shop' : 'role_customer'), a.current ? ' · ' + t('acc_this') : ''),
        h('span', { class: 'muted tiny' }, t('key_fp'), ' ', a.key, ' · ', dateStr(a.createdAt)))))),
    h('button', { class: 'btn primary wide', 'data-test': 'new-account', onclick: () => { s.close(); api.lock(); accounts.createNew(); } }, icon('plus'), t('acc_new')),
    h('button', { class: 'btn ghost wide', onclick: () => s.close() }, t('close')),
  ]);
}

async function eraseThisAccount() {
  if (!(await confirmBox(t('acc_erase_q'), t('acc_erase'), t('cancel')))) return;
  api.lock();
  await accounts.erase(accounts.currentId());
  accounts.switchTo(accounts.currentId()); // reopen the same slot, now empty → welcome screen
}

function lockScreen() {
  const pin = h('input', { class: 'input pin-input', type: 'password', inputmode: 'numeric', maxlength: 6, autofocus: true,
    autocomplete: 'current-password', 'data-test': 'pin', onkeydown: e => e.key === 'Enter' && submit() });
  const msg = h('p', { class: 'msg', 'data-test': 'lock-msg' });
  const who = h('div', { class: 'acc-card', 'data-test': 'lock-account' });
  api.identityInfo().then(async info => {
    const me = (await accounts.list()).find(a => a.current);
    if (info && me) who.replaceChildren(icon(info.role === 'shop' ? 'shop' : 'user', 'acc-ic'),
      h('div', {}, h('b', {}, t(info.role === 'shop' ? 'role_shop' : 'role_customer')),
        h('div', { class: 'muted tiny' }, t('key_fp'), ' ', me.key, ' · ', dateStr(me.createdAt))));
  });
  let timer = null;
  function showWait() {
    const ms = accounts.pinWait();
    clearTimeout(timer);
    if (ms > 0) {
      pin.disabled = true;
      msg.textContent = t('pin_locked', { s: Math.ceil(ms / 1000) });
      timer = setTimeout(showWait, 1000);
    } else { pin.disabled = false; if (msg.dataset.wait) msg.textContent = ''; }
    msg.dataset.wait = ms > 0 ? '1' : '';
  }
  async function submit() {
    if (accounts.pinWait() > 0) return showWait();
    msg.textContent = '…';
    if (await api.unlock(pin.value)) { accounts.pinOk(); msg.textContent = ''; render(); return; }
    const n = accounts.pinFailed();
    pin.value = '';
    msg.textContent = t('wrong_pin') + (n < 5 ? ' (' + (5 - n) + ')' : '');
    if (navigator.vibrate) navigator.vibrate([60, 60, 60]);
    showWait();
  }
  setTimeout(() => { pin.focus(); showWait(); }, 50);
  return h('div', { class: 'page welcome' },
    h('div', { class: 'hero' }, h('div', { class: 'logo' }, '⛓'), h('h1', {}, t('app_name'))),
    h('main', {}, who, h('label', {}, t('enter_pin')), pin, msg,
      h('button', { class: 'btn primary wide', 'data-test': 'unlock', onclick: submit }, t('unlock')),
      h('button', { class: 'btn wide', 'data-test': 'switch-account', onclick: accountsSheet }, icon('user'), t('acc_switch')),
      h('button', { class: 'btn ghost wide', 'data-test': 'erase-account', onclick: eraseThisAccount }, t('acc_forgot'))));
}

/* ---------- scanning: one handler for every QR type ---------- */
export async function scanAndHandle() {
  const text = await scanQR();
  if (!text) return;
  let msg;
  try { msg = api.decodeQR(text); } catch (e) { return toast(errorText(e), 'bad'); }
  const role = api.me().role;
  try {
    if (msg.t === 'PA' && role === 'shop') {
      const l = await api.acceptPairReply(msg);
      toast(t('paired_ok', { name: l.custName }), 'good');
      return go('#/c/' + l.lid);
    }
    if (msg.t === 'PO' && role === 'customer') {
      const { ledger, reply } = await api.joinShop(msg);
      state.reply = { lid: ledger.lid, qr: reply, title: t('joined', { name: ledger.shopName }) };
      return go('#/reply');
    }
    if (msg.t === 'EP') { // the other side's proposal → review it
      const review = await api.reviewProposal(msg);
      if (review.status === 'already') {
        state.reply = { lid: review.ledger.lid, qr: await api.approvalQR(review.ledger.lid, review.body.q), title: t('already_approved') };
        return go('#/reply');
      }
      state.review = review;
      return go('#/review');
    }
    if (msg.t === 'EA' || msg.t === 'ER') { // approval of MY proposal
      const r = await api.applyApprovalOrRejection(msg);
      toast(r.status === 'rejected' ? t('rejected_ok') : t('approved_ok'), r.status === 'rejected' ? 'bad' : 'good');
      return go(common.ledgerHash(r.ledger.lid));
    }
    if (msg.t === 'PP' && role === 'customer') { await api.storePassport(msg); toast(t('passport_saved'), 'good'); return go('#/passports'); }
    if (msg.t === 'HC') return showCompareResult(await api.compareResult(msg));
    if (msg.t === 'PP') return showPassportCheck(await api.verifyPassport(msg));
    toast(t('err_wrong-code'), 'bad');
  } catch (e) {
    if (e.code === 'rewrite-attempt') {
      const s = sheet([h('div', { class: 'alert big' }, icon('warn'), t('rewrite_attempt', { seq: e.seq })),
        h('button', { class: 'btn wide', onclick: () => s.close() }, t('close'))]);
    } else toast(errorText(e), 'bad');
  }
}

/* ---------- dispute finder ---------- */
export async function compareSheet(lid) {
  const s = sheet([
    h('h2', {}, t('compare')),
    h('p', { class: 'muted' }, t('compare_desc')),
    qrView(await api.compareQR(lid)),
    h('button', { class: 'btn primary wide', 'data-test': 'compare-scan', onclick: () => { s.close(); scanAndHandle(); } }, icon('scan'), t('compare_scan')),
    h('button', { class: 'btn ghost wide', onclick: () => s.close() }, t('close')),
  ]);
}

function showCompareResult(r) {
  let text, cls = 'alert';
  if (r.status === 'same') { text = t('cmp_same', { n: r.count }); cls = 'alert good'; }
  else if (r.status === 'differ') {
    text = t('cmp_differ', { seq: r.seq, a: typeLabel(r.mine.t) + ' ' + rs(r.mine.a), b: typeLabel(r.theirs.t) + ' ' + rs(r.theirs.a) });
    cls = 'alert bad';
  } else if (r.status === 'i-have-more') text = t('cmp_i_more', { n: r.extra });
  else text = t('cmp_they_more', { n: r.extra });
  const s = sheet([h('h2', {}, t('compare')), h('div', { class: cls + ' big', 'data-test': 'compare-result' }, text),
    h('button', { class: 'btn wide', onclick: () => s.close() }, t('close'))]);
}

/* ---------- passport ---------- */
export function passportCard(info) {
  return h('div', { class: 'passport ' + (info.valid ? 'valid' : 'invalid') },
    h('div', { class: 'passport-head' }, icon(info.valid ? 'ok' : 'warn'), h('b', {}, info.valid ? t('passport_valid') : t('passport_invalid'))),
    h('div', { class: 'passport-name' }, info.customer),
    h('div', {}, t('passport_line', { k: info.entries, cr: rs(info.credit), pd: rs(info.paid) })),
    h('div', { class: 'muted tiny' }, info.shop, ' · ', t('shop_key'), ' ', info.shopKey, ' · ', dateStr(info.date)));
}

function showPassportCheck(info) {
  const s = sheet([h('h2', {}, t('passports')), passportCard(info),
    h('button', { class: 'btn wide', onclick: () => s.close() }, t('close'))]);
}

/* ---------- settings ---------- */
async function settingsScreen() {
  const s = await api.getSettings();
  const m = api.me();
  const seg = (key, options) => h('div', { class: 'seg' },
    options.map(([val, label]) => h('button', { class: 'seg-btn' + (s[key] === val ? ' on' : ''), 'data-set': key + '=' + val,
      onclick: async () => { await api.saveSettings({ [key]: val }); render(); } }, label)));
  const tamperOn = await api.demoTamperActive();

  const importInput = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, onchange: async () => {
    const f = importInput.files[0];
    if (!f) return;
    const pin = prompt(t('enter_pin'));
    if (!pin) return;
    try { await api.importBackup(JSON.parse(await f.text()), pin); toast(t('restore_done'), 'good'); go('#/'); }
    catch (e) { toast(errorText(e.message === 'bad-pin' ? { code: 'bad-pin' } : e.message === 'bad-backup' ? { code: 'bad-backup' } : e), 'bad'); }
  } });

  return page(t('settings'), { back: '#/' },
    h('section', { class: 'card' },
      h('label', {}, t('language')), seg('lang', [['ur', 'اردو'], ['en', 'English']]),
      h('label', {}, t('numerals')), seg('numerals', [['western', t('numerals_western')], ['urdu', t('numerals_urdu')]]),
      h('label', {}, t('power_mode')), seg('power', [['auto', t('power_auto')], ['on', t('power_on')], ['off', t('power_off')]]),
      h('label', {}, t('talking_keypad')), seg('talk', [[true, t('on')], [false, t('off')]])),
    h('section', { class: 'card' },
      h('h3', {}, t('voice')),
      h('p', { class: 'muted', 'data-test': 'voice-src' }, s.lang === 'ur'
        ? t({ device: 'voice_src_device', clips: 'voice_src_clips', none: 'voice_src_none' }[await urduVoiceSource()])
        : t('voice_src_en')),
      h('button', { class: 'btn wide', 'data-test': 'voice-test', onclick: () => sayEntry(m.name, 'C', 1550) }, icon('speak'), t('voice_test'))),
    m.role === 'shop' ? h('button', { class: 'btn wide', 'data-test': 'my-shops', onclick: shop.shopsSheet }, icon('shop'), t('shops')) : null,
    h('section', { class: 'card' },
      h('div', {}, h('b', {}, m.name), ' — ', t(m.role === 'shop' ? 'role_shop' : 'role_customer')),
      h('div', { class: 'muted' }, t('my_key'), ': ', h('code', {}, await api.myFingerprint()))),
    h('section', { class: 'card' },
      h('h3', {}, t('backup')),
      h('button', { class: 'btn wide', onclick: async () => {
        const b = await api.exportBackup();
        downloadFile(`udhaar-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(b));
        toast(t('backup_done'), 'good');
      } }, t('backup_export')),
      h('button', { class: 'btn wide', onclick: () => importInput.click() }, t('backup_import')), importInput),
    h('section', { class: 'card' },
      h('h3', {}, t('demo')),
      tamperOn
        ? h('button', { class: 'btn wide', 'data-test': 'undo-tamper', onclick: async () => { await api.demoUndoTamper(); go('#/'); } }, t('demo_undo'))
        : h('button', { class: 'btn danger wide', 'data-test': 'tamper', onclick: async () => {
          try { const r = await api.demoTamper(); toast(t('demo_tampered', { seq: r.seq, from: rs(r.from), to: rs(r.to) }), 'bad'); go(m.role === 'shop' ? '#/c/' + r.lid : '#/s/' + r.lid); }
          catch (e) { toast(errorText(e), 'bad'); }
        } }, t('demo_tamper'))),
    h('section', { class: 'card' },
      h('h3', {}, t('about')), h('p', { class: 'muted' }, t('limits_text'))),
    h('section', { class: 'card' },
      h('h3', {}, t('acc_title')),
      h('button', { class: 'btn wide', 'data-test': 'switch-account', onclick: () => { api.lock(); accountsSheet(); } }, icon('user'), t('acc_switch')),
      h('button', { class: 'btn wide', 'data-test': 'new-account', onclick: () => { api.lock(); accounts.createNew(); } }, icon('plus'), t('acc_new')),
      h('button', { class: 'btn danger wide', 'data-test': 'erase-account', onclick: eraseThisAccount }, t('acc_erase'))),
    h('button', { class: 'btn wide', onclick: () => { api.lock(); go('#/'); } }, t('lock_now')),
    h('p', { class: 'muted tiny center' }, 'Udhaar Chain v1.3 · ', h('span', { id: 'sw-status' }, navigator.serviceWorker && navigator.serviceWorker.controller ? t('offline_ready') : '')));
}

/* ---------- boot ---------- */
window.addEventListener('hashchange', () => {
  document.querySelectorAll('.sheet').forEach(s => s.remove()); // close pop-ups when moving screens
  render();
});
document.addEventListener('visibilitychange', () => {
  // Auto-lock after 5 minutes in the background.
  if (document.hidden) window.__hiddenAt = Date.now();
  else if (window.__hiddenAt && Date.now() - window.__hiddenAt > 5 * 60 * 1000 && api.me()) { api.lock(); render(); }
});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // When a new version of the app is installed, reload once so the user never
  // keeps running old files from the cache.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    .then(reg => reg.update().catch(() => {}))
    .catch(() => {});
}
render();
