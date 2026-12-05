// i18n.js — Urdu (default, right-to-left) and English strings.
// NOTE: Urdu wording should be reviewed by native speakers before real use.

const ur = {
  shops: 'میری دکانیں', shops_n: '{n} دکان', shop_change: 'دکان بدلیں', all_shops_total: 'سب دکانوں کی کل وصولی',
  add_shop: 'نئی دکان شامل کریں', add_shop_hint: 'ہر دکان کی اپنی چابی اور اپنے گاہک ہوں گے۔ گاہک اسے الگ دکان کے طور پر دیکھیں گے۔',
  new_shop_name: 'نئی دکان کا نام', shop_added: '{name} شامل ہو گئی',
  voice: 'آواز', voice_test: 'آواز آزمائیں', voice_src_device: 'اردو آواز: فون کی اپنی اردو آواز',
  voice_src_clips: 'اردو آواز: ایپ کے اندر محفوظ اردو آڈیو (آف لائن)', voice_src_none: 'اردو آواز دستیاب نہیں — صرف اسکرین پر',
  voice_src_en: 'انگریزی آواز: فون کی آواز',
  acc_switch: 'دوسرا اکاؤنٹ کھولیں', acc_title: 'اس فون پر اکاؤنٹس', acc_hint: 'ہر اکاؤنٹ الگ پن سے بند ہے۔ نام کھولنے کے بعد ہی نظر آتے ہیں۔',
  acc_this: 'یہ والا', acc_new: 'نیا اکاؤنٹ بنائیں', acc_erase: 'یہ اکاؤنٹ مٹائیں',
  acc_erase_q: 'اس اکاؤنٹ کا سارا ڈیٹا اور چابی اس فون سے مٹ جائے گی۔ بیک اپ فائل کے بغیر واپس نہیں آ سکتا۔ پکا؟',
  acc_forgot: 'پن بھول گئے؟ مٹا کر نئے سرے سے شروع کریں', pin_locked: 'بہت زیادہ غلط پن۔ {s} سیکنڈ انتظار کریں',
  customers: 'گاہک', customers_n: '{n} گاہک', search: 'نام سے تلاش کریں', no_match: 'کوئی گاہک نہیں ملا',
  add_another: 'ایک اور گاہک شامل کریں', pair_reuse_hint: 'یہی کوڈ ہر نیا گاہک اسکین کر سکتا ہے',
  nav_home: 'گھر', nav_scan: 'اسکین', nav_check: 'پرچی', nav_passports: 'پاسپورٹ', nav_settings: 'ترتیبات',
  i_paid: 'میں نے ادائیگی کی', i_paid_desc: 'جتنی نقد رقم آپ نے دکاندار کو دی وہ درج کریں۔ دکاندار کی منظوری کے بعد ہی یہ شامل ہوگی۔',
  pending_waiting_shop: 'دکاندار کی منظوری کا انتظار', pending_rejected_shop: 'دکاندار نے یہ ادائیگی منظور نہیں کی۔ یہ شامل نہیں ہوئی۔',
  show_to_shop: 'دکاندار: منظوری کے لیے یہ کوڈ اسکین کریں', scan_shop_approval: 'دکاندار کی منظوری اسکین کریں',
  review_title_shop: 'گاہک کہتا ہے کہ اس نے ادائیگی کی', review_shop_hint: 'صرف تب منظور کریں جب رقم واقعی آپ کو مل گئی ہو',
  approve_show_cust: 'یہ کوڈ گاہک کو دکھائیں',
  'err_only-payment': 'گاہک صرف ادائیگی درج کر سکتا ہے', 'err_stale-pending': 'اس دوران دوسرا اندراج شامل ہو گیا — دوبارہ درج کریں', 'err_bad-state': 'یہ کام اب ممکن نہیں',
  app_name: 'اُدھار چین',
  tagline: 'نہ سرور، نہ انٹرنیٹ، نہ اکاؤنٹ — صرف دو فون اور ایک QR کوڈ',
  choose_lang: 'زبان', choose_role: 'آپ کون ہیں؟',
  role_shop: 'دکاندار', role_customer: 'گاہک',
  role_shop_desc: 'میں اُدھار دیتا ہوں', role_customer_desc: 'میں اُدھار لیتا ہوں',
  your_name: 'آپ کا نام', shop_name: 'دکان کا نام',
  pin: 'پن (4 سے 6 ہندسے)', pin_again: 'پن دوبارہ', pin_hint: 'پن یاد رکھیں — اسی سے آپ کا ڈیٹا محفوظ (encrypted) ہے',
  create: 'شروع کریں', pins_differ: 'دونوں پن ایک جیسے نہیں', pin_short: 'پن کم از کم 4 ہندسوں کا ہو',
  creating: 'آپ کی خفیہ چابی بن رہی ہے…',
  unlock: 'کھولیں', enter_pin: 'پن درج کریں', wrong_pin: 'غلط پن', lock: 'تالا',
  home_receivable: 'کل وصولی', home_owed: 'آپ کا کل اُدھار',
  add_customer: 'نیا گاہک', scan: 'QR اسکین', check_slip: 'پرچی چیک', join_shop: 'دکان سے جڑیں',
  passports: 'اُدھار پاسپورٹ', settings: 'ترتیبات',
  no_customers: 'ابھی کوئی گاہک نہیں۔ "نیا گاہک" دبائیں۔', no_shops: 'ابھی کوئی دکان نہیں۔ "دکان سے جڑیں" دبائیں۔',
  has_phone: 'گاہک کے پاس اسمارٹ فون ہے', has_phone_desc: 'مکمل حفاظت: دونوں فون دستخط کریں گے',
  no_phone: 'اسمارٹ فون نہیں ہے', no_phone_desc: 'انگوٹھا موڈ، SMS اور پرچی (ہلکی حفاظت)',
  pair_show_title: 'گاہک: یہ کوڈ اسکین کریں', pair_step2: 'پھر گاہک کے فون کا جوابی کوڈ اسکین کریں',
  scan_reply: 'جوابی کوڈ اسکین کریں', customer_name: 'گاہک کا نام', phone_optional: 'فون نمبر (اختیاری، SMS کے لیے)',
  save: 'محفوظ کریں', paired_ok: '{name} جُڑ گئے',
  credit: 'اُدھار', payment: 'واپسی', correction: 'درستی', settle: 'حساب برابر',
  balance: 'بقایا', owes_you: '{name} کے ذمے', you_owe: '{name} کا اُدھار', settled_zero: 'کوئی بقایا نہیں',
  intact: 'ریکارڈ درست ہے', broken: 'خبردار! اندراج #{seq} میں تبدیلی کی گئی ہے',
  history: 'تاریخچہ', no_entries: 'ابھی کوئی اندراج نہیں',
  mode_sig: 'دونوں کے دستخط', mode_thumb: 'انگوٹھے سے تصدیق (گاہک کا دستخط نہیں)',
  evidence_photo: 'پرچی کی تصویر', amount: 'رقم (روپے)', note_optional: 'نوٹ (اختیاری)',
  next: 'آگے', back: 'واپس', cancel: 'منسوخ', done: 'ٹھیک ہے', close: 'بند کریں', discard: 'ختم کریں',
  review: 'تصدیق کریں', new_balance: 'نیا بقایا: {n}', read_aloud: 'سن کر بتائیں',
  sign_show: 'دستخط کر کے QR دکھائیں',
  pending_waiting: 'گاہک کی منظوری کا انتظار', pending_rejected: 'گاہک نے انکار کیا۔ یہ اندراج شامل نہیں ہوا۔',
  show_to_customer: 'گاہک: منظوری کے لیے یہ کوڈ اسکین کریں', scan_approval: 'گاہک کی منظوری اسکین کریں',
  approved_ok: 'منظور! دونوں فونز میں محفوظ', rejected_ok: 'انکار — شامل نہیں ہوا',
  thumb_title: 'گاہک: سنیں، پھر یہاں انگوٹھا رکھ کر دبائے رکھیں', thumb_hold: 'دو سیکنڈ دبائے رکھیں', thumb_done: 'تصدیق ہو گئی',
  photo_title: 'اختیاری: انگوٹھے والی پرچی کی تصویر', photo_take: 'تصویر لیں', photo_skip: 'چھوڑیں', photo_added: 'تصویر شامل',
  slip_title: 'پرچی', check_code: 'چیک کوڈ', sms_send: 'SMS رسید بھیجیں', phone_needed: 'فون نمبر لکھیں',
  slip_hint: 'یہ کوڈ پرچی پر لکھ کر گاہک کو دیں',
  check_title: 'پرانی پرچی چیک کریں', check_enter: 'پرچی پر لکھا 6 حرفی کوڈ', check_btn: 'چیک کریں',
  check_ok: 'پرچی ریکارڈ سے ملتی ہے ✓', check_bad: 'خبردار! پرچی بننے کے بعد یہ اندراج بدلا گیا', check_none: 'اس کوڈ کا کوئی اندراج نہیں',
  check_balance_then: 'اُس وقت بقایا', check_balance_now: 'آج کا بقایا',
  correction_ref: 'کس اندراج کی درستی؟', plus: 'بڑھائیں (+)', minus: 'کم کریں (−)',
  settle_q: 'بقایا صفر ہے۔ دونوں کے لیے "حساب برابر" درج کریں؟',
  passport_make: 'اُدھار پاسپورٹ بنائیں', passport_desc: 'دستخط شدہ ثبوت کہ {name} نے سب کچھ واپس کیا',
  passport_valid: 'اصلی پاسپورٹ ✓', passport_invalid: 'جعلی یا بدلا ہوا پاسپورٹ ✗', passport_saved: 'پاسپورٹ محفوظ',
  passport_line: '{k} اندراج · {cr} لیے · {pd} واپس', passport_none: 'ابھی کوئی پاسپورٹ نہیں۔ حساب برابر کرنے پر دکاندار سے لیں۔',
  passport_show: 'دوسری دکان کو دکھائیں', shop_key: 'دکان کی چابی',
  compare: 'ملان کریں', compare_desc: 'دوسرا فون یہ کوڈ اسکین کرے — یا اس کا کوڈ اسکین کریں', compare_scan: 'دوسرے فون کا کوڈ اسکین کریں',
  cmp_same: 'دونوں فون ایک جیسے ہیں ({n} اندراج) ✓', cmp_differ: 'اندراج #{seq} مختلف ہے: اس فون پر {a}، دوسرے فون پر {b}',
  cmp_i_more: 'اس فون پر {n} نئے اندراج زیادہ ہیں', cmp_they_more: 'دوسرے فون پر {n} نئے اندراج ہیں (شاید منظوری اسکین نہیں ہوئی)',
  approve: 'منظور', reject: 'انکار', review_title: 'دکان منظوری مانگ رہی ہے',
  approve_show: 'یہ کوڈ دکاندار کو دکھائیں', already_approved: 'پہلے ہی منظور — کوڈ دوبارہ دکھا رہے ہیں',
  rewrite_attempt: 'خبردار! دکان آپ کے منظور شدہ اندراج #{seq} کو بدلنے کی کوشش کر رہی ہے',
  show_last_approval: 'آخری منظوری کوڈ دکھائیں', joined: '{name} سے جُڑ گئے۔ یہ کوڈ دکاندار کو دکھائیں۔',
  scan_title: 'کیمرہ QR کوڈ کی طرف کریں', paste_code: 'یا کوڈ کا متن یہاں چسپاں کریں', use_code: 'کوڈ استعمال کریں',
  camera_denied: 'کیمرہ دستیاب نہیں۔ کوڈ کا متن چسپاں کریں۔', copy_code: 'کوڈ کا متن کاپی کریں', copied: 'کاپی ہو گیا',
  language: 'زبان', numerals: 'ہندسے', numerals_western: '123', numerals_urdu: '۱۲۳',
  power_mode: 'بجلی بچت موڈ', power_auto: 'خودکار', power_on: 'آن', power_off: 'آف', power_badge: 'بچت',
  talking_keypad: 'بولنے والا کی پیڈ', on: 'آن', off: 'آف', my_key: 'میری چابی',
  backup: 'بیک اپ', backup_export: 'بیک اپ فائل بنائیں', backup_import: 'بیک اپ سے بحال کریں',
  backup_done: 'بیک اپ فائل محفوظ (پن سے encrypted)', restore_done: 'ڈیٹا بحال ہو گیا',
  demo: 'ڈیمو (ججز کے لیے)', demo_tamper: 'پرانا اندراج چھیڑیں', demo_undo: 'چھیڑ چھاڑ واپس کریں',
  demo_tampered: 'اندراج #{seq} خفیہ طور پر {from} سے {to} کیا گیا', lock_now: 'ابھی تالا لگائیں',
  reset: 'سب کچھ مٹائیں', reset_q: 'اس فون سے سارا ڈیٹا اور چابی مٹ جائے گی۔ پکا؟',
  about: 'حدود', limits_text: 'یہ ایپ وہی ریکارڈ کرتی ہے جس پر دونوں متفق ہوں۔ یہ ادائیگی کا نظام نہیں۔ تبدیلی پکڑی جاتی ہے مگر روکی نہیں جا سکتی۔ فون کی گھڑی بدلی جا سکتی ہے، اس لیے وقت ثبوت نہیں۔ بغیر اسمارٹ فون والے گاہک کو ہلکی حفاظت ملتی ہے۔',
  offline_ready: 'آف لائن تیار ✓', key_fp: 'چابی',
  err_generic: 'کچھ غلط ہو گیا', 'err_wrong-code': 'یہ اس کام کا کوڈ نہیں', 'err_not-for-me': 'یہ کوڈ کسی اور دکان کا ہے',
  'err_bad-signature': 'دستخط درست نہیں — کوڈ جعلی یا بدلا ہوا ہے', err_overpay: 'رقم بقایا سے زیادہ ہے — اجازت نہیں',
  'err_amount-invalid': 'رقم درست نہیں', 'err_not-zero': 'بقایا ابھی صفر نہیں', 'err_nothing-to-settle': 'کوئی اندراج نہیں',
  'err_already-settled': 'حساب پہلے ہی برابر ہے', 'err_pending-exists': 'پہلے پچھلی منظوری مکمل کریں',
  'err_unknown-shop': 'یہ دکان آپ سے جُڑی نہیں', 'err_hash-mismatch': 'کوڈ راستے میں بدلا گیا — رد',
  'err_chain-mismatch': 'یہ اندراج آپ کے ریکارڈ سے نہیں جُڑتا — ملان کریں', 'err_out-of-order': 'اندراج ترتیب میں نہیں (متوقع #{seq}) — ملان کریں',
  'err_no-pending': 'کوئی زیرِ التوا اندراج نہیں', 'err_not-matching': 'یہ منظوری اس اندراج کی نہیں',
  'err_not-udhaar': 'یہ اُدھار چین کا کوڈ نہیں', 'err_bad-code': 'کوڈ پڑھا نہیں جا سکا', 'err_own-code': 'یہ آپ کا اپنا کوڈ ہے',
  'err_code-invalid': '6 حروف (0-9، A-F) لکھیں', 'err_bad-backup': 'بیک اپ فائل درست نہیں', 'err_bad-pin': 'اس بیک اپ کا پن غلط ہے',
  'err_name-required': 'نام لکھیں', 'err_nothing-to-tamper': 'پہلے کوئی اُدھار درج کریں', 'err_nothing-to-undo': 'واپس کرنے کو کچھ نہیں',
  'err_chain-broken': 'ریکارڈ میں تبدیلی ہے — پاسپورٹ نہیں بن سکتا', 'err_no-ledger': 'کھاتہ نہیں ملا', 'err_no-entry': 'اندراج نہیں ملا',
  'err_rewrite-attempt': 'خبردار! منظور شدہ اندراج بدلنے کی کوشش', 'err_wrong-mode': 'غلط قسم کا اندراج', err_locked: 'پہلے پن سے کھولیں',
};

const en = {
  shops: 'My shops', shops_n: '{n} shop(s)', shop_change: 'change shop', all_shops_total: 'All shops, total to receive',
  add_shop: 'Add a new shop', add_shop_hint: 'Each shop has its own key and its own customers. Customers see it as a separate shop.',
  new_shop_name: 'New shop name', shop_added: '{name} added',
  voice: 'Voice', voice_test: 'Test the voice', voice_src_device: 'Urdu voice: the phone’s own Urdu voice',
  voice_src_clips: 'Urdu voice: built-in Urdu audio (works offline)', voice_src_none: 'No Urdu voice — shown on screen only',
  voice_src_en: 'English voice: the phone’s voice',
  acc_switch: 'Open another account', acc_title: 'Accounts on this device', acc_hint: 'Each account is locked with its own PIN. Names appear only after unlocking.',
  acc_this: 'this one', acc_new: 'Create new account', acc_erase: 'Erase this account',
  acc_erase_q: 'All data and the key of this account will be erased from this device. It cannot be recovered without a backup file. Sure?',
  acc_forgot: 'Forgot PIN? Erase and start fresh', pin_locked: 'Too many wrong PINs. Wait {s} seconds',
  customers: 'Customers', customers_n: '{n} customers', search: 'Search by name', no_match: 'No customer found',
  add_another: 'Add another customer', pair_reuse_hint: 'Every new customer can scan this same code',
  nav_home: 'Home', nav_scan: 'Scan', nav_check: 'Slip', nav_passports: 'Passports', nav_settings: 'Settings',
  i_paid: 'I paid', i_paid_desc: 'Enter the cash you gave the shopkeeper. It is added only after the shopkeeper approves.',
  pending_waiting_shop: 'Waiting for shopkeeper approval', pending_rejected_shop: 'The shopkeeper did not accept this payment. It was NOT added.',
  show_to_shop: 'Shopkeeper: scan this code to approve', scan_shop_approval: "Scan shopkeeper's approval",
  review_title_shop: 'Customer says they paid', review_shop_hint: 'Approve only if you really received this money',
  approve_show_cust: 'Show this code to the customer',
  'err_only-payment': 'A customer can only record payments', 'err_stale-pending': 'Another entry was added meanwhile — please enter it again', 'err_bad-state': 'This action is no longer possible',
  app_name: 'Udhaar Chain',
  tagline: 'No server, no internet, no account — just two phones and a QR code',
  choose_lang: 'Language', choose_role: 'Who are you?',
  role_shop: 'Shopkeeper', role_customer: 'Customer',
  role_shop_desc: 'I give credit', role_customer_desc: 'I take credit',
  your_name: 'Your name', shop_name: 'Shop name',
  pin: 'PIN (4 to 6 digits)', pin_again: 'PIN again', pin_hint: 'Remember your PIN — it encrypts your data',
  create: 'Start', pins_differ: 'PINs do not match', pin_short: 'PIN must be at least 4 digits',
  creating: 'Creating your private key…',
  unlock: 'Unlock', enter_pin: 'Enter PIN', wrong_pin: 'Wrong PIN', lock: 'Lock',
  home_receivable: 'Total to receive', home_owed: 'Total you owe',
  add_customer: 'New customer', scan: 'Scan QR', check_slip: 'Check slip', join_shop: 'Join a shop',
  passports: 'Udhaar Passports', settings: 'Settings',
  no_customers: 'No customers yet. Tap "New customer".', no_shops: 'No shops yet. Tap "Join a shop".',
  has_phone: 'Customer has a smartphone', has_phone_desc: 'Full protection: both phones sign',
  no_phone: 'No smartphone', no_phone_desc: 'Thumb mode, SMS and paper slip (lighter protection)',
  pair_show_title: 'Customer: scan this code', pair_step2: "Then scan the reply code on the customer's phone",
  scan_reply: 'Scan reply code', customer_name: 'Customer name', phone_optional: 'Phone number (optional, for SMS)',
  save: 'Save', paired_ok: '{name} connected',
  credit: 'Credit', payment: 'Payment', correction: 'Correction', settle: 'Settled',
  balance: 'Balance', owes_you: '{name} owes you', you_owe: 'You owe {name}', settled_zero: 'Nothing due',
  intact: 'Record is intact', broken: 'Warning! Entry #{seq} has been changed',
  history: 'History', no_entries: 'No entries yet',
  mode_sig: 'Signed by both', mode_thumb: 'Thumb-confirmed (not signed by customer)',
  evidence_photo: 'Slip photo', amount: 'Amount (Rs)', note_optional: 'Note (optional)',
  next: 'Next', back: 'Back', cancel: 'Cancel', done: 'Done', close: 'Close', discard: 'Discard',
  review: 'Review', new_balance: 'New balance: {n}', read_aloud: 'Read aloud',
  sign_show: 'Sign and show QR',
  pending_waiting: 'Waiting for customer approval', pending_rejected: 'Customer rejected this entry. It was NOT added.',
  show_to_customer: 'Customer: scan this code to approve', scan_approval: "Scan customer's approval",
  approved_ok: 'Approved! Saved on both phones', rejected_ok: 'Rejected — not added',
  thumb_title: 'Customer: listen, then press and hold your thumb here', thumb_hold: 'Hold for 2 seconds', thumb_done: 'Confirmed',
  photo_title: 'Optional: photo of the thumb-printed slip', photo_take: 'Take photo', photo_skip: 'Skip', photo_added: 'Photo added',
  slip_title: 'Slip', check_code: 'Check code', sms_send: 'Send SMS receipt', phone_needed: 'Enter phone number',
  slip_hint: 'Write this code on the slip for the customer',
  check_title: 'Check an old paper slip', check_enter: '6-character code from the slip', check_btn: 'Check',
  check_ok: 'Slip matches the record ✓', check_bad: 'Warning! This entry was changed after the slip was made', check_none: 'No entry has this code',
  check_balance_then: 'Balance then', check_balance_now: 'Balance now',
  correction_ref: 'Correcting which entry?', plus: 'Increase (+)', minus: 'Reduce (−)',
  settle_q: 'Balance is zero. Record "Settled" for both?',
  passport_make: 'Make Udhaar Passport', passport_desc: 'Signed proof that {name} repaid everything',
  passport_valid: 'Genuine passport ✓', passport_invalid: 'Fake or altered passport ✗', passport_saved: 'Passport saved',
  passport_line: '{k} entries · {cr} taken · {pd} repaid', passport_none: 'No passports yet. Ask the shop for one when you settle.',
  passport_show: 'Show to another shop', shop_key: 'Shop key',
  compare: 'Compare', compare_desc: "Other phone scans this code — or scan theirs", compare_scan: "Scan other phone's code",
  cmp_same: 'Both phones match ({n} entries) ✓', cmp_differ: 'Entry #{seq} differs: this phone {a}, other phone {b}',
  cmp_i_more: 'This phone has {n} newer entries', cmp_they_more: 'Other phone has {n} newer entries (approval not scanned yet?)',
  approve: 'Approve', reject: 'Reject', review_title: 'The shop asks for your approval',
  approve_show: 'Show this code to the shopkeeper', already_approved: 'Already approved — showing the code again',
  rewrite_attempt: 'Warning! The shop is trying to change entry #{seq}, which you already approved',
  show_last_approval: 'Show last approval code', joined: 'Connected to {name}. Show this code to the shopkeeper.',
  scan_title: 'Point the camera at the QR code', paste_code: 'Or paste the code text here', use_code: 'Use code',
  camera_denied: 'Camera not available. Paste the code text instead.', copy_code: 'Copy code text', copied: 'Copied',
  language: 'Language', numerals: 'Numerals', numerals_western: '123', numerals_urdu: '۱۲۳',
  power_mode: 'Power saving mode', power_auto: 'Auto', power_on: 'On', power_off: 'Off', power_badge: 'Saver',
  talking_keypad: 'Talking keypad', on: 'On', off: 'Off', my_key: 'My key',
  backup: 'Backup', backup_export: 'Create backup file', backup_import: 'Restore from backup',
  backup_done: 'Backup file saved (encrypted with your PIN)', restore_done: 'Data restored',
  demo: 'Demo (for judges)', demo_tamper: 'Tamper with an old entry', demo_undo: 'Undo tampering',
  demo_tampered: 'Entry #{seq} secretly changed from {from} to {to}', lock_now: 'Lock now',
  reset: 'Erase everything', reset_q: 'All data and the key will be erased from this phone. Sure?',
  about: 'Honest limits', limits_text: 'The app records what both people agreed. It is not a payment system. Changes are detected, not prevented. Phone clocks can be changed, so times are not proof. Customers without smartphones get lighter protection.',
  offline_ready: 'Ready offline ✓', key_fp: 'Key',
  err_generic: 'Something went wrong', 'err_wrong-code': 'This is not the right code for this step', 'err_not-for-me': 'This code belongs to another shop',
  'err_bad-signature': 'Signature is invalid — the code is fake or altered', err_overpay: 'Amount is more than the balance — not allowed',
  'err_amount-invalid': 'Amount is not valid', 'err_not-zero': 'Balance is not zero yet', 'err_nothing-to-settle': 'No entries yet',
  'err_already-settled': 'Already settled', 'err_pending-exists': 'Finish the previous approval first',
  'err_unknown-shop': 'You are not connected to this shop', 'err_hash-mismatch': 'The code was changed on the way — refused',
  'err_chain-mismatch': 'This entry does not link to your record — compare phones', 'err_out-of-order': 'Entry out of order (expected #{seq}) — compare phones',
  'err_no-pending': 'No pending entry', 'err_not-matching': 'This approval is for a different entry',
  'err_not-udhaar': 'Not an Udhaar Chain code', 'err_bad-code': 'Could not read the code', 'err_own-code': 'This is your own code',
  'err_code-invalid': 'Type 6 characters (0-9, A-F)', 'err_bad-backup': 'Backup file is not valid', 'err_bad-pin': 'Wrong PIN for this backup',
  'err_name-required': 'Enter a name', 'err_nothing-to-tamper': 'Record a credit first', 'err_nothing-to-undo': 'Nothing to undo',
  'err_chain-broken': 'Record has been changed — cannot make a passport', 'err_no-ledger': 'Account not found', 'err_no-entry': 'Entry not found',
  'err_rewrite-attempt': 'Warning! Attempt to change an approved entry', 'err_wrong-mode': 'Wrong kind of entry', err_locked: 'Unlock with your PIN first',
};

const DICTS = { ur, en };
let lang = 'ur';
let numerals = 'western';

export function setLang(l) {
  lang = DICTS[l] ? l : 'ur';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
}
export function getLang() { return lang; }
export function setNumerals(n) { numerals = n === 'urdu' ? 'urdu' : 'western'; }

export function t(key, vars) {
  let s = DICTS[lang][key] ?? en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
  return num(s);
}

/** Convert Western digits to Urdu digits if that setting is on. */
export function num(text) {
  const s = String(text);
  return numerals === 'urdu' ? s.replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : s;
}

/** "Rs 1,25,000" using South Asian lakh grouping. */
export function rs(n) {
  const sign = n < 0 ? '−' : '';
  return num(sign + 'Rs ' + Math.abs(n).toLocaleString('en-IN'));
}

export function dateStr(ts) {
  const d = new Date(ts);
  const p = x => String(x).padStart(2, '0');
  return num(`${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`);
}

export function errorText(e) {
  const code = e && (e.code || e.message);
  const key = 'err_' + code;
  if (DICTS.en[key]) return t(key, e);
  console.error(e);
  return t('err_generic');
}

export const _dicts = DICTS; // for the key-coverage test
