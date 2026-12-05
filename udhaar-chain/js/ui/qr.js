// qr.js — show a QR code, and scan one with the camera.
// Generator: qrcode-generator (MIT). Scanner: the browser's BarcodeDetector when
// available (fast, native on Android Chrome), otherwise jsQR (Apache-2.0).
// Both libraries are bundled in js/lib — nothing is loaded from the internet.

import { h, sheet, toast } from './dom.js';
import { t } from './i18n.js';

let lowPower = false;
export function setScanLowPower(on) { lowPower = on; }

/** Returns an element showing the QR, plus a "copy code text" button (useful on laptops). */
export function qrView(text, caption) {
  const qr = window.qrcode(0, text.length > 900 ? 'L' : 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const box = h('div', { class: 'qr', role: 'img', 'aria-label': caption || 'QR code', 'data-qr': text });
  box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 3, scalable: true });
  const copy = h('button', {
    class: 'btn small ghost',
    onclick: async () => {
      try { await navigator.clipboard.writeText(text); toast(t('copied')); }
      catch { prompt(t('copy_code'), text); }
    },
  }, t('copy_code'));
  return h('div', { class: 'qr-wrap' },
    caption ? h('p', { class: 'qr-caption' }, caption) : null,
    box,
    h('p', { class: 'muted tiny', dir: 'ltr' }, text.length + ' bytes'),
    copy);
}

/**
 * Open the scanner. Resolves with the decoded text, or null if cancelled.
 * Always offers a "paste code" box so it also works without a camera.
 */
export function scanQR() {
  return new Promise(resolve => {
    let stream = null, timer = null, done = false, detector = null;
    const video = h('video', { playsinline: true, muted: true, autoplay: true, class: 'scan-video' });
    const status = h('p', { class: 'muted' }, t('scan_title'));
    const paste = h('textarea', { class: 'input', rows: 3, placeholder: 'UC1.{…}', 'data-test': 'paste' });

    const finish = (val) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (stream) stream.getTracks().forEach(tr => tr.stop());
      s.close();
      resolve(val);
    };

    const s = sheet([
      h('h2', {}, t('scan')),
      h('div', { class: 'scan-box' }, video, h('div', { class: 'scan-frame' })),
      status,
      h('details', { class: 'paste' },
        h('summary', {}, t('paste_code')),
        paste,
        h('button', { class: 'btn', 'data-test': 'use-code', onclick: () => paste.value.trim() && finish(paste.value.trim()) }, t('use_code'))),
      h('button', { class: 'btn ghost wide', onclick: () => finish(null) }, t('cancel')),
    ]);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    async function tick() {
      if (done) return;
      try {
        if (video.readyState >= 2) {
          if (detector) {
            const codes = await detector.detect(video);
            if (codes.length) return finish(codes[0].rawValue);
          } else if (window.jsQR) {
            const w = Math.min(640, video.videoWidth);
            const hgt = Math.round(video.videoHeight * (w / video.videoWidth));
            canvas.width = w; canvas.height = hgt;
            ctx.drawImage(video, 0, 0, w, hgt);
            const img = ctx.getImageData(0, 0, w, hgt);
            const code = window.jsQR(img.data, w, hgt, { inversionAttempts: 'dontInvert' });
            if (code && code.data) return finish(code.data);
          }
        }
      } catch { /* keep trying */ }
      timer = setTimeout(tick, lowPower ? 400 : 150);
    }

    (async () => {
      try {
        if ('BarcodeDetector' in window) {
          const formats = await window.BarcodeDetector.getSupportedFormats();
          if (formats.includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        }
      } catch { detector = null; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        if (done) { stream.getTracks().forEach(tr => tr.stop()); return; }
        video.srcObject = stream;
        await video.play().catch(() => {});
        tick();
      } catch {
        status.textContent = t('camera_denied');
        s.el.querySelector('details').open = true;
      }
    })();
  });
}
