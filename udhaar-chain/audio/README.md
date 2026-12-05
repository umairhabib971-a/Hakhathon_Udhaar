# Urdu audio clips

When the app language is **Urdu**, read-back is always spoken in Urdu:

1. If the phone has its own Urdu text-to-speech voice, the app uses it (it can also say names).
2. Otherwise it plays these **bundled clips** (cached by the service worker, so they work offline on any phone or laptop).

The 114 clips (numbers 0–99, سو, ہزار, لاکھ, کروڑ, اُدھار, واپسی, درستی, حساب برابر, روپے, ٹھیک ہے؟, بقایا, منفی, دکان, گاہک)
were generated with the open-source **espeak-ng** Urdu voice. The words are listed in `js/ui/urdu-words.js`.

## Regenerate

```bash
sudo apt install espeak-ng ffmpeg     # Ubuntu/Debian
node tools/make-urdu-audio.mjs        # run from the project folder
```

## Use a human voice instead (more natural)

Record each word as a short mono `.mp3` with exactly the same file name (for example `n55.mp3` = پچپن)
and replace the file in `audio/ur/`. Then bump `VERSION` in `sw.js` so phones download the new clips.
