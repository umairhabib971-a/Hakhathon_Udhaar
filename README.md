# Udhaar Chain · اُدھار چین

**No server, no internet, no account, and neither side can cheat: just two phones and a QR code.**

Softcom '27 Hackathon · Theme: **Jugaad 2.0** (ACM GIKI)

Udhaar Chain gives a kiryana shopkeeper and their customer **the same signed record of credit (udhaar)** that neither can quietly change. Every entry is linked by a SHA-256 hash chain and signed by **both** phones. The phones sync by scanning QR codes, so it works fully in **airplane mode**.

> Live demo: `https://<your-github-username>.github.io/udhaar-chain/`

---

## Features

| | Shopkeeper | Customer |
|---|---|---|
| Pair by QR (no account) | ✅ | ✅ |
| Credit, part-payments, correction, settled | ✅ proposes + signs | ✅ approves + signs on own phone |
| "I paid": customer records a cash payment, shop approves | ✅ approves | ✅ proposes (payments only) |
| Bottom navigation bar (Home, Scan, Slip/Passports, Settings) | ✅ | ✅ |
| Several shops per shopkeeper, each with its own key and any number of customers (count + search) | ✅ | ✅ sees each shop separately |
| Several accounts per device, switch / erase from the lock screen | ✅ | ✅ |
| Wrong-PIN lockout (5 tries, then 30 s doubling) | ✅ | ✅ |
| Auto-update: new version installs and reloads once | ✅ | ✅ |
| Own copy of the ledger, works offline | ✅ | ✅ |
| Tamper warning (hash chain + signatures) | ✅ | ✅ |
| Dispute finder: shows the first entry where the phones differ | ✅ | ✅ |
| Udhaar Passport: signed proof of full repayment, verifiable by any shop offline | makes | stores + shows |
| Angootha Mode for customers without a smartphone (read-aloud + thumb hold + optional inked-slip photo hashed into the chain) | ✅ | — |
| Paper slip with 6-character check code + "Check slip" screen | ✅ | — |
| SMS receipt through the phone's own SMS app (Roman Urdu) | ✅ | — |
| Urdu (RTL) / English, Urdu or Western numerals | ✅ | ✅ |
| Read-aloud, talking keypad, rupee-note pictures, shapes + colours | ✅ | ✅ |
| **Urdu speech always in Urdu, offline**: phone's Urdu voice, else bundled Urdu clips | ✅ | ✅ |
| Power Mode (dark, no animation; auto on low battery where supported) | ✅ | ✅ |
| PIN-encrypted storage, encrypted backup file | ✅ | ✅ |

**Design rule (overpayment):** a payment larger than the balance is **blocked**.
**Rejected entries** stay pending and are never added to the chain.
**Customers can propose payments only**; the shopkeeper must approve them, because only the shop knows the cash was received. Credit is always the shopkeeper's decision.

---

## How it works offline

1. First visit (online): the **service worker** (`sw.js`) caches every app file (~300 KB).
2. Every later visit: files load from the cache; no network is needed.
3. Data lives in **IndexedDB** on the phone, encrypted with a key from the user's PIN.
4. Hashing, signing and encryption use the browser's built-in **WebCrypto**.
5. The two phones exchange data by **QR code** (screen → camera).

---

## Folder structure

```
udhaar-chain/
├── index.html               App shell (loads CSS, QR libs, app.js)
├── manifest.webmanifest     PWA manifest ("Add to Home Screen")
├── sw.js                    Service worker → offline cache
├── css/style.css            Mobile-first, RTL-aware styles + Power Mode
├── icons/                   App icons (192, 512)
├── audio/
│   ├── clips.json           List of bundled Urdu clips
│   └── ur/                  114 Urdu word clips (.mp3, 263 KB) used for offline Urdu speech
├── tools/make-urdu-audio.mjs  Regenerates the Urdu clips (espeak-ng + ffmpeg)
├── js/
│   ├── app.js               Boot, router, lock screen, settings, scan handler
│   ├── core/                ← "BACKEND": runs on the phone, no DOM
│   │   ├── api.js           The ONLY interface the UI calls
│   │   ├── accounts.js      Several accounts per device, PIN lockout
│   │   ├── chain.js         Hash chain, balance, rules, verification, dispute finder
│   │   ├── crypto.js        WebCrypto: ECDSA P-256, SHA-256, PBKDF2, AES-GCM
│   │   ├── store.js         Encrypted data layer (session, ledgers, entries…)
│   │   ├── db.js            IndexedDB wrapper (commits before "saved")
│   │   ├── protocol.js      QR message format (UC1.{json})
│   │   └── util.js          Encoding, canonical JSON, Urdu text normalisation
│   ├── ui/                  ← FRONTEND
│   │   ├── shop.js          Shopkeeper screens
│   │   ├── customer.js      Customer screens (incl. "I paid")
│   │   ├── common.js        Shared: review proposal, reply QR, pending block
│   │   ├── widgets.js       Icons, keypad, thumb pad, notes picture, rows
│   │   ├── qr.js            Show QR / scan QR (BarcodeDetector or jsQR)
│   │   ├── audio.js         Read-back: phone Urdu voice → bundled Urdu clips
│   │   ├── urdu-words.js    The Urdu words the app speaks (shared with the clip tool)
│   │   ├── i18n.js          Urdu + English strings
│   │   └── dom.js           Tiny DOM helpers
│   └── lib/                 Bundled QR libraries (minified)
├── tests/core.test.mjs      Two-phone engine tests (Node)
├── docs/                    Integration guide (Word)
├── .github/workflows/       CI: runs the tests on every push
└── .nojekyll                Tells GitHub Pages to serve files as-is
```

---

## Run locally

Any static file server works (the camera needs `localhost` or HTTPS):

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

**Old data from an earlier run?** The browser keeps data per address. On the lock screen press
**Forgot PIN? Erase and start fresh** (or **Open another account → Create new account**).

**Two "phones" on one laptop:** open `http://localhost:8080/` (shopkeeper) and
`http://localhost:8080/?profile=customer` (customer) in two tabs. Each profile has
its own database. Use **"Copy code text"** under a QR and the **"paste the code"** box
in the scanner instead of a camera.

### Tests

```bash
npm install
npm test
```

---

## Deploy on GitHub Pages (public link)

1. Create a **public** repository named `udhaar-chain` on GitHub.
2. Upload all files in this folder (drag-and-drop on GitHub works, or use git):
   ```bash
   git init && git add . && git commit -m "Udhaar Chain"
   git branch -M main
   git remote add origin https://github.com/<you>/udhaar-chain.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch →
   Branch: `main` / `(root)` → Save**.
4. After about a minute the app is live at `https://<you>.github.io/udhaar-chain/`.
5. Open it once on each phone (online), then **Add to Home Screen**. It now works in airplane mode.

When you change any file, bump `VERSION` in `sw.js` so phones fetch the update.

---

## Demo script (≈ 3 minutes)

1. Both phones open the app → turn on **airplane mode** on camera.
2. Shop: *New customer → Has smartphone* → customer scans → shop scans reply.
3. Credit Rs 500 → customer scans, hears the read-back, approves → shop scans approval.
4. Payments Rs 200 and Rs 100 → **both screens show Rs 200**.
5. Shop: *Settings → Demo → Tamper* → red warning. *Compare* → customer phone shows
   "Entry #1 differs: Rs 500 vs Rs 800".
6. Angootha Mode: no-smartphone customer, thumb hold, slip with check code, *Check slip*.
7. Settle → *Udhaar Passport* → customer stores it → another shop verifies it offline.
8. Settings → Power Mode **On**.

---

## Measures (Lean Machine Award)

| Measure | Value |
|---|---|
| Total app size | ~615 KB incl. 263 KB Urdu audio (≈350 KB gzipped) |
| Own code (HTML + CSS + JS) | ~135 KB, no framework |
| Runtime dependencies | 2 bundled QR libraries (qrcode-generator, jsQR) |
| Network after first load | 0 bytes |
| QR payload: entry proposal | ~300–450 bytes |
| Server cost | Rs 0 (static hosting) |

Fill in after testing: lowest-spec phone, scan speed, battery use in normal and Power Mode.

---

## Honest limits

- It records what both people agreed. It is **not** a payment system and cannot prove goods or money changed hands.
- **Tamper-evident, not tamper-proof**; it cannot detect two people who forge history together.
- Phone clocks can be changed, so times are informative, not proof.
- Angootha Mode, SMS and paper slips give **lighter** protection than two signed phones; the thumb hold records consent, not identity.
- A 4-digit PIN can be guessed by someone who copies the phone's storage; longer PINs are safer.
- First visit needs internet once. iPhone Safari may clear data for unused sites; use backups.
- Urdu wording should be reviewed by native speakers. The bundled Urdu audio is synthetic (espeak-ng); replace clips with human recordings for a more natural voice.

No AI or third-party service is used (rule 7.3 does not apply).

See [CREDITS.md](CREDITS.md) for third-party code. License: MIT.
