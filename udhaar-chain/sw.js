// sw.js — service worker: makes the app work in airplane mode.
// On the first (online) visit it saves every app file in the phone's cache.
// After that, every request is answered from the cache — no network needed.
// Bump VERSION whenever you change any file, so phones pick up the update.

const VERSION = 'udhaar-chain-v1.3.0';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/app.js',
  './js/core/accounts.js',
  './js/core/api.js',
  './js/core/chain.js',
  './js/core/crypto.js',
  './js/core/db.js',
  './js/core/protocol.js',
  './js/core/store.js',
  './js/core/util.js',
  './js/ui/audio.js',
  './js/ui/common.js',
  './js/ui/customer.js',
  './js/ui/dom.js',
  './js/ui/i18n.js',
  './js/ui/qr.js',
  './js/ui/shop.js',
  './js/ui/urdu-words.js',
  './js/ui/widgets.js',
  './js/lib/qrcode.min.js',
  './js/lib/jsQR.min.js',
  './audio/clips.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // cache: 'reload' skips the browser's HTTP cache, so a new version never stores old files.
    await cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    // Optional Urdu audio clips: cache whatever is listed in audio/clips.json.
    try {
      const list = await (await fetch('./audio/clips.json', { cache: 'reload' })).json();
      await cache.addAll((list.clips || []).map(c => new Request('./audio/ur/' + c + '.mp3', { cache: 'reload' })));
    } catch { /* no clips recorded yet — the app falls back to phone TTS */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    // Cache first (offline), ignoring ?profile=… style query strings.
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const shell = await cache.match('./index.html');
      if (shell) return shell;
    }
    try { return await fetch(req); }
    catch { return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } }); }
  })());
});
