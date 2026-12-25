# How the demo video is made

Every app shot is real footage of https://labside.vercel.app, filmed by a script in a fresh browser.

1. `node scripts/video/capture.mjs` films the seven shots into `raw/`. Add shot numbers to film only some.
2. `node scripts/video/tone.mjs` makes the Color Watch sound for shot 5.

**About the sound:** browsers can't record their own audio this way, so the Color Watch tone was
rebuilt from the app's pitch formula (`lib/audio.ts`) and the readings logged while filming.

The recordings and videos are too big for git, so the scripts rebuild them.
