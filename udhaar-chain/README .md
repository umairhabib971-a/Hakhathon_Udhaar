# Udhaar Chain · اُدھار چین

**No server, no internet, no account, and neither side can cheat: just two phones and a QR code.**

Softcom '27 Hackathon · Theme: **Jugaad 2.0** (ACM GIKI)

Udhaar Chain gives a kiryana shopkeeper and their customer **the same signed record of credit (udhaar)** that neither can quietly change. Every entry is linked by a SHA-256 hash chain and signed by **both** phones. The phones sync by scanning QR codes, so it works fully in **airplane mode**.

> Live demo: `https://umairhabib971-a.github.io/Hakhathon_Udhaar/`

---

## The problem

In kiryana shops across Pakistan, goods are sold on credit (**udhaar**) and written in a paper notebook (**khata**) that belongs to the shopkeeper alone.

1. **One-sided record.** Only the shopkeeper holds the record; the customer has nothing of their own to check against.
2. **Disputes.** "I only owed 500, not 800." Without a shared record, neither side can prove what was agreed, and trust breaks down on both sides.
3. **Fragile records.** The notebook can be lost, damaged, misread or quietly changed.
4. **Existing apps don't fix this.** Digital khata apps are mostly single-owner ledgers kept by the shopkeeper, usually in the cloud. The customer gets a message or a report, not an independent, tamper-evident copy, and the apps need internet and an account.

## Who it is for

| User | Situation | What they need |
|---|---|---|
| **Kiryana shopkeeper** (primary) | Gives credit to regular customers in a mohalla; entry-level smartphone, patchy data, power cuts; more comfortable in Urdu than English | Record credit and part-payments in seconds, in Urdu, even offline, and be protected from "I never took that" |
| **Customer with a smartphone** | Buys on credit and repays in pieces | Their own signed copy of the record, to check the balance anytime and prove what they paid |
| **Customer without a smartphone, or with low literacy** | Basic phone or no phone; may not read numbers easily | Read-aloud in Urdu, thumb confirmation, a paper slip with a check code, an SMS receipt |

**Moment of use:** the few seconds at the counter when a customer takes goods on credit or pays back part of what they owe.

**Success in two minutes:** the shopkeeper records an entry in Urdu, the customer approves it on their own phone, and **both screens show the same balance**, with no internet.

## Constraints we designed for

| Constraint | How Udhaar Chain meets it |
|---|---|
| No or weak internet (2G) | Works fully in airplane mode after the first visit |
| Low-end phones | Small plain-JavaScript web app, no framework, no install |
| Power cuts and low battery | Every entry is saved the moment it is confirmed; Power Mode |
| Low literacy, Urdu speakers | Urdu-first interface, Urdu speech, banknote pictures, icons and shapes |
| No accounts, no cost | Keys made on the phone; free static hosting; no server, no paid services, no AI |

## Our answer

Udhaar Chain turns the notebook into a **shared truth**: every entry is signed by **both** phones and linked in a hash chain, so neither side can invent or change an entry alone, and any edit shows a warning. The phones exchange entries by **QR code**, so no network is needed. It is best described as a **dispute-proof trust layer for credit**, not just another khata app.

---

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

## Logical structure (architecture)

Udhaar Chain is a **serverless, offline-first web app**. There is no backend server: the "backend" runs inside each phone's browser, and the two phones talk to each other by QR code.

### 1. Layers

```mermaid
flowchart TB
    subgraph PHONE["Each phone (shopkeeper or customer)"]
        UI["1. Presentation layer<br/>js/app.js · js/ui/*<br/>screens, navigation bar, keypad, thumb pad,<br/>QR show/scan, Urdu/English, speech"]
        API["2. Application layer (API)<br/>js/core/api.js · accounts.js<br/>the only functions the screens call"]
        DOMAIN["3. Domain layer (rules)<br/>js/core/chain.js · protocol.js<br/>hash chain, balance, business rules,<br/>verification, dispute finder, QR messages"]
        SEC["4. Security layer<br/>js/core/crypto.js<br/>ECDSA P-256 signatures, SHA-256,<br/>PBKDF2 + AES-GCM encryption"]
        DATA["5. Data layer<br/>js/core/store.js · db.js<br/>encrypted records in IndexedDB"]
        UI --> API --> DOMAIN
        API --> SEC
        API --> DATA
        DATA --> SEC
    end
    SW["Service worker (sw.js)<br/>caches the app + Urdu audio → offline"]
    HOST["GitHub Pages<br/>static files only, used once"]
    OTHER["Other phone"]
    HOST -->|first visit| SW --> UI
    UI <-->|"QR codes (screen → camera)"| OTHER
```

| # | Layer | Files | Responsibility |
|---|---|---|---|
| 1 | Presentation | `js/app.js`, `js/ui/*` | Screens for both roles, routing, navigation bar, QR show/scan, speech, text in Urdu and English |
| 2 | Application (API) | `js/core/api.js`, `js/core/accounts.js` | Use cases: pair, propose, review, approve, compare, passport, shops, accounts. The UI calls **only** this layer |
| 3 | Domain | `js/core/chain.js`, `js/core/protocol.js` | Rules that both phones apply identically: hash chain, balance, validation, verification, QR message format |
| 4 | Security | `js/core/crypto.js` | Key pairs, signing and verifying, hashing, PIN-based encryption (WebCrypto only) |
| 5 | Data | `js/core/store.js`, `js/core/db.js` | Encrypted storage in IndexedDB; a write is confirmed only after it is committed |
| – | Offline runtime | `sw.js`, `manifest.webmanifest` | Caches every file so the app opens with no internet; installable to the home screen |

**Rule of integration:** screens never touch the database, crypto or QR format directly. They call `api.js`, which throws short error codes (e.g. `overpay`, `bad-signature`) that the UI turns into Urdu or English messages.

### 2. Main modules

```
Udhaar Chain
├── Shopkeeper module
│   ├── Shops ............ several shops, each with its own key and customers
│   ├── Customers ........ pair by QR, or add without a smartphone
│   ├── Entries .......... credit, payment, correction, settled
│   ├── Angootha Mode .... read-aloud + thumb hold + optional slip photo
│   ├── Slips & SMS ...... check code, "Check slip", SMS receipt
│   └── Udhaar Passport .. signed proof of full repayment
├── Customer module
│   ├── Shops ............ join any number of shops
│   ├── Review ........... check, approve or reject the shop's entries
│   ├── "I paid" ......... record a cash payment for the shop to approve
│   └── Passports ........ store and show to other shops
├── Shared module
│   ├── Dispute finder ... compare two phones, find the first different entry
│   ├── Scanner .......... one handler for every QR type
│   └── Settings ......... language, numerals, Power Mode, voice, backup
└── Platform module
    ├── Accounts ......... several encrypted accounts per device, PIN lockout
    ├── Offline .......... service worker cache, crash-safe saving, auto-update
    └── Speech ........... phone Urdu voice, else bundled Urdu clips
```

### 3. Data model

```mermaid
erDiagram
    ACCOUNT ||--o{ SHOP : "runs (shopkeeper)"
    SHOP ||--o{ LEDGER : "has customers"
    LEDGER ||--o{ ENTRY : "chain of"
    LEDGER ||--o| PENDING : "waiting proposal"
    ENTRY ||--o| EVIDENCE_PHOTO : "optional (thumb mode)"
    ACCOUNT ||--o{ PASSPORT : "stores (customer)"
    ACCOUNT {
        string role "shop or customer"
        string publicKey
        string encryptedPrivateKey
    }
    SHOP {
        string name
        string publicKey
    }
    LEDGER {
        string lid
        string mode "paired or nophone"
        string shopPub
        string custPub
    }
    ENTRY {
        int seq
        string type "C P X S"
        int amount
        string prevHash
        string hash
        string shopSig
        string custSig
    }
```

- **Ledger** = one shop–customer pair. Its ID is derived from both public keys, so both phones compute the same ID.
- **Entry** = one signed record. `prevHash` links it to the entry before; `hash` is SHA-256 of the entry's canonical JSON.
- Everything except the role and public keys is **encrypted with the user's PIN** before it is stored.

### 4. How an entry travels (two signatures, no network)
`mermaid
sequenceDiagram
    participant S as Shopkeeper phone
    participant C as Customer phone
    S->>S: Enter credit Rs 500, check rules, build entry, link to last hash, sign
    S-->>C: QR code (entry + shop signature)
    C->>C: Verify signature, hash, link to own last entry, rules
    C->>C: Read aloud in Urdu, customer approves, sign, save
    C-->>S: QR code (customer signature)
    S->>S: Verify customer signature, save
    Note over S,C: Both phones now hold the same entry with both signatures and show the same balance
```

The same flow runs in reverse for **"I paid"** (the customer proposes, the shopkeeper approves). For customers **without a smartphone**, the shopkeeper's phone records the entry in Angootha Mode, signed by the shop only and clearly labelled as lighter protection.

### 5. QR messages

| Code | From → To | Purpose |
|---|---|---|
| `PO` | shop → customer | Pairing offer (shop name + public key) |
| `PA` | customer → shop | Pairing accept (customer name + key, signed) |
| `EP` | proposer → other side | Entry proposal (entry + proposer's signature) |
| `EA` / `ER` | approver → proposer | Approval or rejection (signed) |
| `HC` | either → either | Dispute finder fingerprints |
| `PP` | shop → customer / any shop | Udhaar Passport (signed) |

Every QR is plain text `UC1.{json}`; a proposal is about 300–450 bytes.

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
   git remote add origin https://umairhabib971-a.github.io/Hakhathon_Udhaar/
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
