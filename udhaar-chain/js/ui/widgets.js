// widgets.js — reusable pieces: icons, rupee-note pictures, talking keypad,
// thumb pad, photo capture, balance card, entry row.
// Colour is never the only signal: every type also has its own SHAPE and word.

import { h, svg } from './dom.js';
import { t, rs, num, dateStr } from './i18n.js';
import { sayDigit } from './audio.js';

/* ---------- icons (inline SVG, no image files) ---------- */
export const ICON = {
  C: '<svg viewBox="0 0 24 24"><path d="M12 3 22 20H2z" fill="currentColor"/></svg>',               // triangle = credit (owes more)
  P: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M6 12h12" stroke="#fff" stroke-width="3"/></svg>', // circle = payment
  S: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor"/><path d="m6 12 4 4 8-8" stroke="#fff" stroke-width="3" fill="none"/></svg>', // square = settled
  X: '<svg viewBox="0 0 24 24"><path d="M12 2 22 12 12 22 2 12z" fill="currentColor"/></svg>',       // diamond = correction
  ok: '<svg viewBox="0 0 24 24"><path d="M12 2 3 6v6c0 5 4 9 9 10 5-1 9-5 9-10V6z" fill="currentColor"/><path d="m8 12 3 3 5-6" stroke="#fff" stroke-width="2.5" fill="none"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 2 23 21H1z" fill="currentColor"/><path d="M12 9v5M12 17v1" stroke="#fff" stroke-width="2.5"/></svg>',
  scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 12h10"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7z"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9 5 3h14l2 6v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM4 14h16v7H4z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  speak: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  slip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>',
  passport: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8 17h8"/></svg>',
  compare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4v16M17 4v16M4 8h6M14 16h6"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m15 5-7 7 7 7"/></svg>',
  thumb: '<svg viewBox="0 0 60 80" fill="none" stroke="currentColor" stroke-width="2.4"><ellipse cx="30" cy="42" rx="26" ry="36"/><ellipse cx="30" cy="44" rx="20" ry="29"/><ellipse cx="30" cy="46" rx="14" ry="22"/><ellipse cx="30" cy="48" rx="8" ry="14"/><path d="M30 42v12"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 21h4V9H2zm20-11a2 2 0 0 0-2-2h-6.3l1-4.6v-.3a1.5 1.5 0 0 0-.4-1L13 1 6.6 7.6A2 2 0 0 0 6 9v10a2 2 0 0 0 2 2h9a2 2 0 0 0 1.8-1.2l3-7.1.2-.7z"/></svg>',
  no: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 5l14 14M19 5 5 19"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4" fill="#fff"/></svg>',
  sms: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 4h18v13H8l-5 4z"/></svg>',
};
export const icon = (name, cls) => svg(ICON[name], cls);

const TYPE_KEY = { C: 'credit', P: 'payment', X: 'correction', S: 'settle' };
export const typeLabel = (tp) => t(TYPE_KEY[tp]);

/** Letter-avatar with a colour AND the first letter (works without colour vision). */
export function avatar(name) {
  let hsh = 0;
  for (const ch of name || '?') hsh = (hsh * 31 + ch.codePointAt(0)) >>> 0;
  return h('span', { class: 'avatar', style: { background: `hsl(${hsh % 360} 45% 40%)` }, 'aria-hidden': 'true' },
    [...(name || '?')][0]);
}

/* ---------- rupee notes picture ---------- */
const NOTES = [
  [5000, '#9a7b2f'], [1000, '#2f5d9a'], [500, '#2f7a4b'], [100, '#a33a3a'],
  [50, '#7a3a8f'], [20, '#c46a1f'], [10, '#3f8f6a'],
];
/** Amount as pictures of rupee notes, e.g. 1500 → [500]×3. Readable without reading numbers. */
export function notesPicture(amount) {
  let n = Math.abs(amount);
  const wrap = h('div', { class: 'notes', 'aria-label': rs(amount) });
  if (n === 0) return wrap;
  for (const [v, col] of NOTES) {
    const k = Math.floor(n / v);
    if (!k) continue;
    n -= k * v;
    wrap.append(h('span', { class: 'note', style: { background: col } },
      h('b', {}, num(v.toLocaleString('en-IN'))),
      k > 1 ? h('i', {}, num('×' + k)) : null));
  }
  if (n) wrap.append(h('span', { class: 'coin' }, num(n)));
  return wrap;
}

/* ---------- talking keypad ---------- */
export function keypad({ onChange, talk, max = 9 }) {
  let value = '';
  const display = h('div', { class: 'kp-display', 'aria-live': 'polite', 'data-test': 'amount' }, num('0'));
  const picture = h('div', { class: 'kp-notes' });
  const render = () => {
    const n = Number(value || 0);
    display.textContent = rs(n);
    picture.replaceChildren(notesPicture(n));
    onChange && onChange(n);
  };
  const press = (k) => {
    if (k === '⌫') value = value.slice(0, -1);
    else if ((value + k).replace(/^0+/, '').length <= max) value = (value + k).replace(/^0+/, '');
    if (talk && /^\d$/.test(k)) sayDigit(Number(k));
    render();
  };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'];
  const grid = h('div', { class: 'kp', dir: 'ltr' },
    keys.map(k => h('button', { class: 'kp-key', type: 'button', 'data-key': k, onclick: () => press(k) }, k === '⌫' ? k : num(k))));
  const el = h('div', { class: 'keypad' }, display, picture, grid);
  return { el, get value() { return Number(value || 0); }, set(v) { value = String(v || ''); render(); } };
}

/* ---------- Angootha (thumb) pad ---------- */
/** Resolves when the thumb has been held for `ms`. Records consent, NOT identity. */
export function thumbPad(ms = 2000) {
  let resolveFn;
  const done = new Promise(r => { resolveFn = r; });
  const ring = h('div', { class: 'thumb-ring' });
  const label = h('div', { class: 'thumb-label' }, t('thumb_hold'));
  const pad = h('button', { class: 'thumb-pad', type: 'button', 'data-test': 'thumb' }, ring, icon('thumb', 'thumb-ic'), label);
  let start = 0, raf = 0, finished = false;
  const stopHold = () => {
    if (finished) return;
    cancelAnimationFrame(raf);
    ring.style.setProperty('--p', '0');
    pad.classList.remove('holding');
  };
  const step = () => {
    const p = Math.min(1, (performance.now() - start) / ms);
    ring.style.setProperty('--p', String(p));
    if (p >= 1) {
      finished = true;
      pad.classList.remove('holding');
      pad.classList.add('done');
      label.textContent = t('thumb_done');
      if (navigator.vibrate) navigator.vibrate(120);
      resolveFn(true);
      return;
    }
    raf = requestAnimationFrame(step);
  };
  pad.addEventListener('pointerdown', (e) => {
    if (finished) return;
    e.preventDefault();
    try { pad.setPointerCapture(e.pointerId); } catch { /* old browsers */ }
    start = performance.now();
    pad.classList.add('holding');
    raf = requestAnimationFrame(step);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => pad.addEventListener(ev, stopHold));
  pad.addEventListener('contextmenu', e => e.preventDefault());
  return { el: pad, done };
}

/* ---------- photo capture (compressed, works offline) ---------- */
export function capturePhoto(maxSide = 480, quality = 0.6) {
  return new Promise(resolve => {
    const input = h('input', { type: 'file', accept: 'image/*', capture: 'environment', style: { display: 'none' } });
    input.onchange = async () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return resolve(null);
      try {
        const bmp = await createImageBitmap(file);
        const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
        const c = document.createElement('canvas');
        c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', quality));
        resolve(new Uint8Array(await blob.arrayBuffer()));
      } catch { resolve(null); }
    };
    document.body.append(input);
    input.click();
  });
}

/* ---------- composite pieces ---------- */
export function integrityBadge(integrity) {
  return integrity.ok
    ? h('div', { class: 'badge ok', 'data-test': 'integrity' }, icon('ok'), t('intact'))
    : h('div', { class: 'badge bad', 'data-test': 'integrity', role: 'alert' }, icon('warn'), t('broken', { seq: integrity.seq }));
}

export function balanceCard(label, amount, extra) {
  return h('section', { class: 'balance-card' },
    h('div', { class: 'muted' }, label),
    h('div', { class: 'big-amount', 'data-test': 'balance' }, amount === 0 ? t('settled_zero') : rs(amount)),
    notesPicture(amount),
    extra || null);
}

export function entryRow(rec, { onClick, balanceAfter } = {}) {
  const b = rec.body;
  return h('li', { class: 'entry type-' + b.t, onclick: onClick, tabindex: onClick ? 0 : null },
    icon(b.t, 'entry-ic'),
    h('div', { class: 'entry-main' },
      h('div', { class: 'entry-top' },
        h('b', {}, typeLabel(b.t)),
        b.t !== 'S' ? h('span', { class: 'entry-amt' }, (b.t === 'P' ? '− ' : b.t === 'X' && b.a < 0 ? '' : '+ ') + rs(b.a)) : null),
      b.n ? h('div', { class: 'entry-note' }, b.n) : null,
      h('div', { class: 'entry-meta' },
        num('#' + rec.seq), ' · ', dateStr(b.ts), ' · ',
        b.m === 'thumb' ? t('mode_thumb') : t('mode_sig'),
        b.e ? ' · 📷' : '',
        balanceAfter !== undefined ? h('span', { class: 'entry-bal' }, ' · ' + t('balance') + ' ' + rs(balanceAfter)) : null)));
}
