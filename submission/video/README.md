# How the demo video is made

Every app shot is real footage of https://labside.vercel.app, filmed by a script in a fresh browser.
Blender draws only the title card, one drawing labeled "Illustration", and the end card.

## Rebuild it

You need Windows, Node.js, Microsoft Edge, FFmpeg (`winget install Gyan.FFmpeg`) and Blender 4.2 LTS
from the Microsoft Store. Then run one command from the project folder:

```
npm run video
```

| Step | Script in `scripts/video/` | What it makes |
|---|---|---|
| Film | `capture.mjs` | The seven shots. Add shot numbers to film only some. |
| Tone | `tone.mjs` | The Color Watch sound for shot 5. `assemble.mjs` runs it for you. |
| Voice | `voice/speak.mjs` | `narration.txt` read by Kokoro, a free AI voice. The first run downloads about 330 MB. |
| Cards | `cards.mjs` | The three Blender cards |
| Join | `assemble.mjs` | `labside-demo.mp4`, a copy with captions in the picture, and `labside-demo.en.srt` |

The videos and recordings are too big for git, so the scripts rebuild them.

## Use your own voice

Save each line of `narration.txt` as `raw/vo-01.wav` to `raw/vo-08.wav`, then run
`node scripts/video/assemble.mjs`. The shots change length to fit. When all eight are there, the end
card no longer says "Narration: AI voice."

- Wear headphones, and sit in a quiet room with the microphone about 15 cm away.
- Read each line twice and keep the better one.

## About the sound

Browsers can't record their own audio this way, so the Color Watch tone was rebuilt from the app's
pitch formula (`lib/audio.ts`) and the readings logged while filming. The quieter tone under the
illustration uses the same formula with made-up, evenly rising readings.
