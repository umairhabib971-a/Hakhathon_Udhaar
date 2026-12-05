// util.js — small helpers shared by every module (no dependencies).

export const te = new TextEncoder();
export const td = new TextDecoder();

/** Bytes → base64url (no padding). */
export function b64u(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url → bytes. */
export function unb64u(str) {
  let s = str.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function toHex(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
}

/**
 * Canonical JSON: keys sorted, no spaces, undefined fields dropped.
 * Two phones must produce byte-identical text for the same entry,
 * otherwise their hashes would differ.
 */
export function canonical(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  const keys = Object.keys(v).filter(k => v[k] !== undefined).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
}

/** JSON with every non-ASCII char escaped (\uXXXX) so QR scanners never mangle Urdu. */
export function asciiJSON(obj) {
  return JSON.stringify(obj).replace(/[\u0080-￿]/g,
    c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

/**
 * Urdu-safe text normalisation, applied BEFORE storing or hashing.
 * Different keyboards type different code points for the same Urdu letter;
 * we fold them to one form so both phones always compute the same hash.
 */
export function normalizeText(s) {
  if (!s) return '';
  return String(s).normalize('NFC')
    .replace(/[​-‏‪-‮⁦-⁩﻿]/g, '') // invisible marks
    .replace(/[يى]/g, 'ی')   // Arabic yeh / alef maksura → Urdu yeh ی
    .replace(/ك/g, 'ک')           // Arabic kaf → keheh ک
    .replace(/ه/g, 'ہ')           // Arabic heh → heh goal ہ
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660)) // Arabic-Indic digits
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6F0)) // Urdu digits
    .replace(/\s+/g, ' ')
    .trim();
}

export function randomId(nBytes = 8) {
  return b64u(crypto.getRandomValues(new Uint8Array(nBytes)));
}

export function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
