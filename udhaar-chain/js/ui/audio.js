// audio.js — offline read-back.
//
// URDU selected:
//   1. The phone's own Urdu text-to-speech voice, if one is installed (natural, says names too).
//   2. Otherwise the BUNDLED Urdu clips in audio/ur/ (generated with espeak-ng, cached by
//      the service worker). These work offline on every device, so Urdu is always spoken
//      in Urdu — never in English. Names are shown on screen but not spoken in this mode.
// ENGLISH selected: the phone's English voice.
// Everything spoken is also shown on screen, so nothing depends on hearing.

import { getLang } from './i18n.js';
import { UR_NUM, WORDS } from './urdu-words.js';

let enabled = true;
export function setAudioEnabled(on) { enabled = on; }

/* ---------- words ---------- */
/** Urdu number → tokens using crore / lakh / hazaar / sau. */
function numberParts(n) {
  n = Math.abs(Math.round(n));
  if (n === 0) return [{ tok: 'n0', ur: UR_NUM[0], en: '0' }];
  const out = [];
  const push = (k, word) => {
    if (k) { out.push({ tok: 'n' + k, ur: UR_NUM[k], en: String(k) }); out.push(word_(word)); }
  };
  push(Math.floor(n / 1e7) % 100, 'crore'); n %= 1e7;
  push(Math.floor(n / 1e5), 'lakh'); n %= 1e5;
  push(Math.floor(n / 1e3), 'hazaar'); n %= 1e3;
  push(Math.floor(n / 100), 'sau'); n %= 100;
  if (n) out.push({ tok: 'n' + n, ur: UR_NUM[n], en: String(n) });
  return out;
}
const word_ = (key) => ({ tok: key, ...WORDS[key] });
const free = (text) => ({ tok: null, ur: text, en: text }); // names: device voice only

/* ---------- bundled clips (Web Audio, gap-free) ---------- */
let clipSet = null;
async function clips() {
  if (clipSet) return clipSet;
  try { clipSet = new Set((await (await fetch('audio/clips.json')).json()).clips || []); }
  catch { clipSet = new Set(); }
  return clipSet;
}
let ctx = null;
const buffers = new Map();
let playing = [];
let playId = 0;

async function buffer(tok) {
  if (!buffers.has(tok)) {
    buffers.set(tok, fetch('audio/ur/' + tok + '.mp3')
      .then(r => r.arrayBuffer())
      .then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej))));
  }
  return buffers.get(tok);
}

async function playClips(tokens) {
  const id = ++playId;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return playClipsSimple(tokens, id);
  ctx = ctx || new AC();
  if (ctx.state === 'suspended') { try { await ctx.resume(); } catch { /* needs a tap first */ } }
  let bufs;
  try { bufs = await Promise.all(tokens.map(buffer)); } catch { return; }
  if (id !== playId) return; // a newer request replaced this one
  let at = ctx.currentTime + 0.05;
  for (const b of bufs) {
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.connect(ctx.destination);
    src.start(at);
    playing.push(src);
    at += b.duration + 0.07;
  }
}

async function playClipsSimple(tokens, id) {
  for (const tk of tokens) {
    if (id !== playId) return;
    await new Promise(res => {
      const a = new Audio('audio/ur/' + tk + '.mp3');
      playing.push({ stop: () => a.pause() });
      a.onended = res; a.onerror = res;
      a.play().catch(res);
    });
  }
}

/* ---------- device text-to-speech ---------- */
function voiceFor(prefix) {
  try { return speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(prefix)) || null; }
  catch { return null; }
}

function speakTTS(text, voice, onFail) {
  if (!('speechSynthesis' in window) || !voice) { onFail && onFail(); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice; u.lang = voice.lang; u.rate = 0.9;
  let started = false;
  u.onstart = () => { started = true; };
  u.onerror = () => { if (!started && onFail) onFail(); };
  speechSynthesis.speak(u);
  // Some phones list an Urdu voice that needs internet: if it never starts, use clips.
  if (onFail) setTimeout(() => { if (!started && !speechSynthesis.speaking) { speechSynthesis.cancel(); onFail(); } }, 1500);
}

export function stop() {
  playId++;
  try { speechSynthesis.cancel(); } catch { /* no TTS */ }
  for (const s of playing) { try { s.stop(); } catch { /* already stopped */ } }
  playing = [];
}

/** Which voice Urdu will use on this device (shown in Settings). */
export async function urduVoiceSource() {
  if (voiceFor('ur')) return 'device';
  const set = await clips();
  return set.size ? 'clips' : 'none';
}

async function speak(parts) {
  if (!enabled) return;
  stop();
  if (getLang() === 'ur') {
    const toks = parts.filter(p => p.tok).map(p => p.tok);
    const set = await clips();
    const useClips = () => { if (toks.length && toks.every(t => set.has(t))) playClips(toks); };
    const ur = voiceFor('ur');
    if (ur) speakTTS(parts.map(p => p.ur).join(' '), ur, useClips);
    else useClips();
    return;
  }
  speakTTS(parts.map(p => p.en).join(' '), voiceFor('en'));
}

/* ---------- public API ---------- */
export function sayEntry(name, type, amount, confirm = true) {
  const parts = [free(name + '،'), word_('w_' + type)];
  if (type !== 'S') {
    if (amount < 0) parts.push(word_('w_minus'));
    parts.push(...numberParts(amount), word_('w_rupay'));
  }
  if (confirm) parts.push(word_('w_confirm'));
  return speak(parts);
}

export function sayBalance(name, amount) {
  const parts = [free(name + '،'), word_('w_balance')];
  if (amount < 0) parts.push(word_('w_minus'));
  parts.push(...numberParts(amount), word_('w_rupay'));
  return speak(parts);
}

export function sayDigit(d) {
  return speak([{ tok: 'n' + d, ur: UR_NUM[d], en: String(d) }]);
}

/** For tests/diagnostics: the clip tokens a sentence would use. */
export const _tokensFor = (type, amount) => [word_('w_' + type), ...numberParts(amount), word_('w_rupay')].map(p => p.tok);

// Voices load asynchronously in some browsers.
try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; } catch { /* none */ }
