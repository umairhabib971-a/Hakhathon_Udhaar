// protocol.js — the QR message format exchanged between the two phones.
// Every QR code is the text "UC1." followed by compact ASCII JSON.
//
//  PO  pair offer      shop → customer   { sn, sp }
//  PA  pair accept     customer → shop   { cn, cp, sp, s }
//  EP  entry proposal  proposer → other  { b, h, s }          (b = entry body, s = proposer signature)
//                      shop proposes any type; customer proposes payments only (b.o = 'K')
//  EA  entry approval  approver → proposer { l, q, h, s }     (s = approver signature)
//  ER  entry rejection approver → proposer { l, q, h, s }
//  HC  hash compare    either → either   { l, from, list, count }
//  PP  udhaar passport shop → customer   { sn, sp, cn, k, cr, pd, ts, s }

import { asciiJSON } from './util.js';

export const PREFIX = 'UC1.';
export const TYPES = ['PO', 'PA', 'EP', 'EA', 'ER', 'HC', 'PP'];

export function encode(msg) {
  return PREFIX + asciiJSON(msg);
}

export function decode(text) {
  const s = String(text || '').trim();
  if (!s.startsWith(PREFIX)) throw new Error('not-udhaar');
  let msg;
  try { msg = JSON.parse(s.slice(PREFIX.length)); } catch { throw new Error('bad-code'); }
  if (!msg || !TYPES.includes(msg.t)) throw new Error('bad-code');
  return msg;
}

/** Strings that get signed — kept in one place so both sides sign the same bytes. */
export const signed = {
  pairAccept: (shopPub, custPub) => 'PA|' + shopPub + '|' + custPub,
  reject: hash => 'REJECT|' + hash,
};
