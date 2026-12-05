// tools/make-urdu-audio.mjs — generates the bundled Urdu voice clips.
// Needs: Node, espeak-ng (with the Urdu voice) and ffmpeg.
//   Ubuntu/Debian:  sudo apt install espeak-ng ffmpeg
//   Run from the project folder:  node tools/make-urdu-audio.mjs
// Output: audio/ur/<token>.mp3 and audio/clips.json (read by js/ui/audio.js).
// To use a human recording instead, replace any .mp3 with the same file name.

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync, rmSync } from 'node:fs';
import { CLIP_TEXT } from '../js/ui/urdu-words.js';

const OUT = 'audio/ur';
mkdirSync(OUT, { recursive: true });
let total = 0;
for (const [token, text] of Object.entries(CLIP_TEXT)) {
  const wav = `/tmp/uc-${token}.wav`;
  execFileSync('espeak-ng', ['-v', 'ur', '-s', '135', '-p', '45', '-w', wav, text]);
  // trim silence at both ends so clips join naturally, mono 22 kHz, small MP3
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-af',
    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
    '-ac', '1', '-ar', '16000', '-b:a', '24k', `${OUT}/${token}.mp3`]);
  rmSync(wav);
  total += statSync(`${OUT}/${token}.mp3`).size;
}
writeFileSync('audio/clips.json', JSON.stringify({ voice: 'espeak-ng ur', clips: Object.keys(CLIP_TEXT) }, null, 1) + '\n');
console.log(`${Object.keys(CLIP_TEXT).length} clips, ${Math.round(total / 1024)} KB`);
