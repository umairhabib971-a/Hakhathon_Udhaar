// crypto.js — all cryptography, using only the browser's built-in WebCrypto.
// ECDSA P-256 for signatures, SHA-256 for hashing, PBKDF2 + AES-GCM for
// encrypting data at rest with a key derived from the user's PIN.

import { te, td, b64u, unb64u, toHex } from './util.js';

const subtle = globalThis.crypto.subtle;
const EC = { name: 'ECDSA', namedCurve: 'P-256' };
const SIGN = { name: 'ECDSA', hash: 'SHA-256' };
export const PBKDF2_ITERATIONS = 150000;

export function randomBytes(n) {
  return globalThis.crypto.getRandomValues(new Uint8Array(n));
}

export async function sha256Hex(text) {
  return toHex(await subtle.digest('SHA-256', te.encode(text)));
}

export async function sha256BytesHex(bytes) {
  return toHex(await subtle.digest('SHA-256', bytes));
}

/** Create this phone's identity. The private key leaves this function only encrypted. */
export async function generateIdentity() {
  const kp = await subtle.generateKey(EC, true, ['sign', 'verify']);
  const pub = b64u(await subtle.exportKey('raw', kp.publicKey));
  const pkcs8 = new Uint8Array(await subtle.exportKey('pkcs8', kp.privateKey));
  return { pub, pkcs8 };
}

/** Import the private key as NON-extractable for use during an unlocked session. */
export function importPrivate(pkcs8) {
  return subtle.importKey('pkcs8', pkcs8, EC, false, ['sign']);
}

const pubCache = new Map();
export async function importPublic(pubB64) {
  if (!pubCache.has(pubB64)) {
    pubCache.set(pubB64, await subtle.importKey('raw', unb64u(pubB64), EC, false, ['verify']));
  }
  return pubCache.get(pubB64);
}

export async function sign(privateKey, message) {
  return b64u(await subtle.sign(SIGN, privateKey, te.encode(message)));
}

export async function verify(pubB64, message, sigB64) {
  try {
    const key = await importPublic(pubB64);
    return await subtle.verify(SIGN, key, unb64u(sigB64), te.encode(message));
  } catch {
    return false;
  }
}

/** Short human-checkable fingerprint of a public key, e.g. "3FA9-C1D2". */
export async function keyFingerprint(pubB64) {
  const h = (await sha256Hex(pubB64)).slice(0, 8).toUpperCase();
  return h.slice(0, 4) + '-' + h.slice(4);
}

export async function deriveKey(pin, salt, iterations = PBKDF2_ITERATIONS) {
  const base = await subtle.importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function encryptBytes(key, bytes) {
  const iv = randomBytes(12);
  const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes);
  return { iv: b64u(iv), ct: b64u(ct) };
}

export async function decryptBytes(key, box) {
  const pt = await subtle.decrypt({ name: 'AES-GCM', iv: unb64u(box.iv) }, key, unb64u(box.ct));
  return new Uint8Array(pt);
}

export async function encryptJSON(key, obj) {
  return encryptBytes(key, te.encode(JSON.stringify(obj)));
}

export async function decryptJSON(key, box) {
  return JSON.parse(td.decode(await decryptBytes(key, box)));
}
