# LabSide plan

Status: the app is built and online at https://labside.vercel.app. Submitting is what is left.

## Eligibility (checked on Devpost, 24 December 2026)

- Ages 13 and up, students only. Solo entries are allowed.
- All countries except Devpost's standard exceptions: Brazil, Crimea, Cuba, Iran, North Korea, Quebec and Russia.
- Minors need a parent or guardian's permission where required.
- The project must be original work from the hackathon period, and must say how generative AI was used.
- Accessibility is one of the five tracks. Every project is considered, so there is no separate entry.
- The deadline, 12:00 AM Pacific on 27 December, is the night of 26 December.

## File layout

```
app/                    pages: / , /lab , /watch-test , /about
components/lab/         one component per stage: Add, Helps, Review, Barriers, Bench
components/watch/       ColorWatch panel, SimulatedCamera, Describe
components/ui/          skip link, display controls, timer, progress bar
lib/guide/schema.ts     Zod schema for a guide
lib/guide/checks.ts     the plain-code safety checks
lib/guide/sentences.ts  splits a handout into sentences
lib/color/              sRGB to CIELAB, color-word table, progress, smoothing
lib/audio/tone.ts       pitch, volume, mute
lib/ai/                 prompt, chatbot mode, WebLLM worker, SmolVLM worker
samples/                three handouts (.txt) and their saved guides (.json)
scripts/                makes and validates the saved guides
tests/unit/ tests/e2e/  Vitest, Playwright and axe
CLAUDE.md README.md CREDITS.md SUBMISSION.md
```

Every AI mode goes through the same path: raw output, Zod, safety checks, Review.
Bench mode only accepts a guide that has been through the checks.

## Five biggest risks

1. **Lighting fools the camera.** Auto-exposure and white balance move colors, and
   "colorless" takes the color of whatever is behind the beaker.
   Plan: measure from the student's own starting color, suggest a white card behind
   the beaker, smooth over time, and require the change to hold before "detected."
2. **The small model gets steps wrong.** Plan: a few sentences at a time, JSON-schema
   output, one retry, then the original sentences marked "Check this step."
3. **School laptops may lack WebGPU, or the network may block the model download.**
   Plan: samples, chatbot mode and Color Watch never need a model.
4. **Safety text gets lost.** "Iodine stains skin and clothing, and is harmful if
   swallowed" has none of the original safety words, so that list alone would miss it.
   Plan: the safety list is every sentence plain code finds in the handout, plus every
   warning the AI finds whose quote is really in the handout. The word list also gains
   harmful, swallow, stain, burn, irritant, poison, sharp, broken glass, do not taste
   and do not eat. An unplaced warning shows on every step.
5. **Four days, one person.** Plan: steps 1 to 3 are a complete demo. Cut voice and
   PDF first, then Describe.

## How each feature is tested

| Feature | Unit tests (Vitest) | In the browser (Playwright) |
|---|---|---|
| Schema and checks | Good guide, invented quote, changed number, missing sentence, missing warning, the iodine sentence above, text aimed at an AI | A failed check shows the original sentence |
| Color math | Published CIELAB values, every color word, progress from 0 to 100% | - |
| Bench mode | Step and timer logic | Keyboard only, focus moves to the step heading |
| Color Watch | Noisy frames, color moving the wrong way, sudden light change | Simulated camera reaches "change detected"; permission denied |
| Review, Barriers, note | Note text, suggestion rules | Bench stays locked until the box is ticked |
| Chatbot mode | Fenced, broken and hostile replies | Paste a reply and reach Review |
| WebLLM and SmolVLM | Fallbacks with a fake model | One real run by hand on a WebGPU laptop; cancel; no WebGPU |
| Every page | - | axe, 320 px wide, reduced motion, forced colors |

## Models (checked 21 December 2026)

- Text: `Qwen2.5-1.5B-Instruct-q4f16_1-MLC`, in WebLLM 0.2.89's built-in list.
  About 870 MB to download and 1.6 GB of graphics memory. The 3B Llama option is
  about 1.8 GB to download, which is a lot for a school laptop.
- Vision: `HuggingFaceTB/SmolVLM-256M-Instruct`, Apache 2.0. Roughly 190 MB with the
  q4f16 files. Precision and WebGPU support still need a real test.
- q4f16 models need the WebGPU `shader-f16` feature. Devices without it get the q4f32 build.
- The Qwen model license is Apache 2.0, from its model card.

## Schedule

| When | Build steps | Status |
|---|---|---|
| 22 December | 1 and 2: checks, color math, samples, Bench mode | Done |
| 23 December | 3 and 4: Color Watch, Review, Barriers. The demo is complete here | Done |
| 24 December | 5 and 6: chatbot mode, on-device AI, Describe | Done |
| 25 December | 7 and 9: Home, About, accessibility, README, deploy by evening | Done, online on 24 December |
| 26 December | Testing, screenshots, video, write-up | To do |

## Choices made unless you say otherwise

- A handout sentence with two actions may become two steps in the same order, both
  showing the same source sentence. Nothing is merged or reordered.
- Watch appears only for color and cloudiness. Describe sits inside Color Watch, so bubbles and solids have neither yet.
- The vitamin C sample uses a clear vitamin C solution, not juice, because juice has
  its own color and would never turn colorless.
- Safety words match generously ("hot plate", "base of the beaker"). An extra warning
  is better than a missing one.
- A sentence in the safety list counts as used in the "every sentence" check.

A science teacher should check all three sample labs before the site is shared.
