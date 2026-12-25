# LabSide

LabSide helps blind, low-vision and colorblind students run a science lab themselves.
It turns the teacher's handout into a guide with one step at a time. When a step depends on a
color, the camera watches for it and a tone rises as the color changes.

It is a static website. There is no server code, account, database, tracking or paid service.

- Website: https://labside.vercel.app
- Code: https://github.com/Sarthak-bit-coder/labside
- Demo video (under 2 minutes, with captions): https://youtu.be/4KEu8VAqTK4

## Try it

1. Open https://labside.vercel.app and choose **Try a sample lab**, then **Vitamin C test**.
2. Or choose **Try Color Watch**, which works without a camera.
3. Or choose **What color is this?** and point your camera at anything. LabSide names the color.

## Run it on your computer

You need Node.js 22 or newer.

```
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm test` | Tests the safety checks, color math and AI handling |
| `npm run typecheck` | Checks the types |
| `npm run build` | Builds the finished site into `out/` |
| `npm run e2e` | Tests the built site in Microsoft Edge, with every other website blocked |
| `npm run video` | Films the live site and rebuilds the demo video. See `submission/video/README.md` first |

## How it works

```
handout ──> AI suggests steps ──> plain code checks them ──> you and your teacher review ──> Bench mode
            (this device, any        (lib/guide/checks.ts)                                    + Color Watch
             chatbot, or a saved
             example)
```

| Folder | What is in it |
|---|---|
| `lib/guide/` | The guide's shape and the safety checks. Start with `checks.ts` |
| `lib/color/` | The color math: how close is this color to the expected one? |
| `lib/ai/` | The chatbot prompt, the on-device text model, and the picture model |
| `components/lab/` | The five stages, from Add to Bench mode |
| `components/watch/` | Color Watch, the color finder and Describe |
| `samples/` | Three sample handouts and their saved guides |
| `scripts/video/` | The scripts that make the demo video |
| `submission/` | The hackathon write-up, screenshots, diagram and video captions |

The AI is never trusted. If a step has a number, word or order that is not in the handout,
LabSide shows the teacher's own sentence and marks it "Check this step."

## Put it online for free

**Vercel Hobby** (free for personal projects, no card needed):

1. Push this repository to GitHub.
2. Sign in at https://vercel.com with GitHub and choose the Hobby plan.
3. Choose **Add New > Project** and import the repository.
4. Leave every setting as it is and choose **Deploy**.
5. Open the link on a phone and a school laptop. The camera needs `https`, which Vercel provides.

This site was put online from the command line instead, with `vercel deploy --prod`. Pushing to GitHub
does not update it, so run that command again after a change. `vercel.json` tells Vercel it is a Next.js site.

**Any other static host:** run `npm run build` and upload the `out/` folder.
On GitHub Pages the site sits in a subfolder, so first add `basePath: "/labside"` to `next.config.ts`.
Also add an empty file named `.nojekyll` to `out/`, or GitHub Pages hides the `_next` folder.
On a free GitHub account, Pages needs a public repository.

## Limits

- LabSide cannot tell you that a lab is safe. Compare every guide with the handout, with your teacher.
- Lighting and shadows can fool Color Watch and the color finder. Neither can tell clear liquid from white.
- On-device AI needs WebGPU, a large download (about 880 MB) and enough memory. School networks may block
  the download. Reading one handout took about 3 to 6 minutes on a laptop with built-in graphics, and the
  graphics chip sometimes stopped partway. Saved samples and chatbot mode avoid all of this.
- "Describe what I see" is weak. In our test it called yellow, green and brown liquid "blue," so LabSide
  removes any color it names and shows the measured color instead.
- It aims for WCAG 2.2 AA and passes automated checks, but that does not prove full conformance.
  See `TESTING.md` for the checks a person still has to do.

Credits and AI use are in `CREDITS.md`.
