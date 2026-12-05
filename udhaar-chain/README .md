# Udhaar Chain · اُدھار چین

**No server, no internet, no account, and neither side can cheat: just two phones and a QR code.**

Softcom '27 Hackathon · Theme: **Jugaad 2.0** (ACM GIKI)

Udhaar Chain gives a kiryana shopkeeper and their customer **the same signed record of credit (udhaar)** that neither can quietly change. Every entry is linked by a SHA-256 hash chain and signed by **both** phones. The phones sync by scanning QR codes, so it works fully in **airplane mode**.

> Live demo: `https://umairhabib971-a.github.io/Hakhathon_Udhaar/`
## Features

### A. Core ledger (trust between shop and customer)

1. **Two-signature entries.** Every entry is signed by both the shopkeeper's phone and the customer's phone (ECDSA P-256), so neither side can add or change an entry alone.
2. **Hash chain.** Each entry stores the SHA-256 fingerprint of the entry before it. Editing any old entry breaks the chain and shows a red warning.
3. **Add-only history.** Entries are never edited or deleted. Mistakes are fixed with a **correction** entry that both sides approve.
4. **Entry types.** Credit (udhaar), payment (wapsi), correction (durusti) and settled (hisaab barabar), each with its own icon, shape and colour.
5. **Part-payments.** The balance is credits minus payments, so a customer can repay in any number of pieces.
6. **Overpayment blocked.** A payment larger than the balance is refused (stated design rule).
7. **Rejected entries never added.** A rejected entry stays pending until discarded and never enters the chain.

### B. Shopkeeper side

8. **Several shops per shopkeeper.** One account can run many shops. Each shop has its own key, its own customers and its own total; a switcher at the top of Home moves between them.
9. **Any number of customers per shop.** Customer count, name search and an "Add another customer" button.
10. **Pair by QR.** A new customer joins by scanning the shop's code; the same code works for every customer. No account or phone number needed.
11. **Propose entries.** Credit, payment, correction and settled, entered on a large keypad and read aloud before signing.
12. **Approve customer payment claims.** The shop reviews and approves or rejects payments the customer reports.
13. **Angootha Mode** for customers without a smartphone: the entry is read aloud, the customer holds a thumb on the screen to confirm, and an optional photo of an inked-thumb slip is hashed into the chain. Labelled "thumb-confirmed, not signed by customer".
14. **Paper slip with check code.** A 6-character code links each slip to its entry; the **Check slip** screen tells whether an old slip still matches the record.
15. **SMS receipt** through the phone's own SMS app, in Roman Urdu so it shows on any basic phone.
16. **Udhaar Passport.** When an account is settled, the shop issues a signed certificate of full repayment.

### C. Customer side

17. **Own signed copy of every ledger**, checked independently on the customer's phone and viewable offline at any time.
18. **Review before approving.** Every shop entry is checked (signature, hash, link to the last entry, rules), shown large with rupee-note pictures and read aloud, then approved or rejected.
19. **"I paid".** The customer records a cash payment, which is added only after the shopkeeper approves it. Customers can record payments only, never credit.
20. **Several shops.** One customer can join many shops and sees each as a separate ledger with a combined total.
21. **Passports.** Store Udhaar Passports and show them to a new shop, which can verify them offline.

### D. Both sides

22. **Dispute finder.** Two phones compare fingerprints and show the first entry where they differ, e.g. "Entry #1: Rs 500 vs Rs 800".
23. **Bottom navigation bar.** Home, Scan, Slip or Passports, Settings, with large icons and words.
24. **One scanner for every QR type.** Camera scanning, plus a paste-code fallback for laptops.

### E. Works offline, survives power cuts

25. **Fully offline after the first visit.** A service worker caches the app; no internet, server or account is needed.
26. **Crash-safe saving.** Each entry is committed to the phone's database before the app says "saved".
27. **Power Mode.** Dark, animation-free screen; switches on automatically on low battery where the browser supports it, with a manual switch always available.
28. **Auto-update.** A new version installs and the app reloads itself once.

### F. Urdu-first and accessible

29. **Urdu (right-to-left) and English**, with Urdu or Western numerals.
30. **Urdu speech, always in Urdu, offline.** Uses the phone's own Urdu voice if installed; otherwise 114 bundled Urdu audio clips.
31. **Talking keypad and read-back** before any entry is signed.
32. **Rupee-note pictures** show amounts as banknotes, so reading numbers is not required.
33. **Not colour-only.** Shapes, icons and words carry meaning too; the full flow needs no hearing or speech.

### G. Security and privacy

34. **Keys made on the phone.** No hardcoded keys, no server, no third-party service, no AI.
35. **PIN-encrypted storage.** Names, amounts, notes, photos and private keys are encrypted (PBKDF2 + AES-GCM).
36. **Wrong-PIN lockout.** After 5 wrong PINs: 30 seconds, doubling with each further miss (max 1 hour).
37. **Several accounts per device.** Each is separately encrypted; switching reloads the app so no unlocked key carries over. Erase an account from the lock screen if the PIN is forgotten.
38. **Encrypted backup file** that restores with the same PIN.
39. **Minimal data.** Only a name or nickname, amounts, an optional note and an optional phone number for SMS.

### H. For judges and testing

40. **Demo tamper button.** Secretly changes an old entry to show detection live, and can be undone.
41. **Two phones on one laptop** using `?profile=customer` in the address, or the account switcher.
42. **16 automated backend tests** (`npm test`) that simulate two phones.

---

## How it works offline

1. First visit (online): the **service worker** (`sw.js`) caches every app file (~300 KB).
2. Every later visit: files load from the cache; no network is needed.
3. Data lives in **IndexedDB** on the phone, encrypted with a key from the user's PIN.
4. Hashing, signing and encryption use the browser's built-in **WebCrypto**.
5. The two phones exchange data by **QR code** (screen → camera).

---

## Folder structure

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
   bash
   git init && git add . && git commit -m "Udhaar Chain"
   git branch -M main
   git remote add origin https://github.com/<you>/udhaar-chain.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch →
   Branch: `main` / `(root)` → Save**.
4. After about a minute the app is live at `https://umairhabib971-a.github.io/Hakhathon_Udhaar/`.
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
