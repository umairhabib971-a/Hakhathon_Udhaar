// dom.js — tiny DOM helpers (no framework).

export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

/** Inline SVG from markup string. */
export function svg(markup, cls) {
  const span = document.createElement('span');
  span.className = 'ic' + (cls ? ' ' + cls : '');
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = markup;
  return span;
}

export function mount(node) {
  const root = document.getElementById('app');
  root.replaceChildren(node);
  window.scrollTo(0, 0);
}

let toastTimer;
export function toast(message, kind = 'info') {
  let t = document.getElementById('toast');
  if (!t) { t = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
  t.className = 'toast show ' + kind;
  t.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
}

/** Full-screen sheet. Returns { el, close }. */
export function sheet(content, { onClose } = {}) {
  const wrap = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'sheet-body' }, content));
  const close = () => { wrap.remove(); onClose && onClose(); };
  document.body.append(wrap);
  return { el: wrap, close };
}

export function confirmBox(text, okLabel, cancelLabel) {
  return new Promise(resolve => {
    const s = sheet([
      h('p', { class: 'lead' }, text),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => { s.close(); resolve(false); } }, cancelLabel),
        h('button', { class: 'btn danger', onclick: () => { s.close(); resolve(true); } }, okLabel)),
    ]);
  });
}

export function downloadFile(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
