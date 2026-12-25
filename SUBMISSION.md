# Hackathon submission

Items marked TODO are for you to fill in. Nothing here claims that disabled users tested LabSide.

## Project title

LabSide

## Description

Many lab steps say "stop when the color disappears." If you are blind, have low vision or are
colorblind, that step means waiting for someone else to tell you what happened.

LabSide turns a teacher's handout into a guide with one step at a time. When a step depends on a
color, the camera measures the liquid and a tone rises as it gets closer to the expected color. Then
LabSide says "change detected," shows it in words, and vibrates on phones that support it.

It never changes the lab. Safety warnings are copied word for word, and every step the AI suggests is
checked against the handout by plain code. The student and teacher review it before the lab starts.

## Technical explanation

- **Static website.** Next.js and TypeScript, with no server code. Nothing a student types reaches us.
- **Safety checks.** AI output is only a suggestion. Plain code confirms that each step comes from a
  handout sentence and that its numbers, units, words and word order match. When a check fails, the
  student sees the teacher's own sentence, marked "Check this step." Sentences that no step uses are
  listed, not hidden.
- **Three ways to make a guide.** A small language model in the browser (Qwen2.5 1.5B, through WebLLM and
  WebGPU), any chatbot by copy and paste, or saved examples, where no AI runs. All three go through the same checks.
- **Color Watch.** No AI. It averages the pixels in the middle of the picture, corrects for the room's
  light using something white in view, converts to CIELAB (a color space built to match how people see
  differences), and measures how far the color has moved toward the target.
- **What color is this?** No AI. The same measurement names the color in the middle of the camera picture and
  says it out loud. It says so when a color is close to a second name, when the square holds two colors, or
  when the room is too dark. We tuned the names with the public xkcd color survey.
- **Describe what I see.** An optional small vision model (SmolVLM 256M) describes one still picture.
  Dark or blurry pictures are refused first. When we tested the real model on drawings, it called yellow,
  green and brown liquid "blue," so plain code removes any sentence that names a color or gives advice.
  The color shown beside the description is always the measured one.

## Visual demonstration

The screenshots are in `submission/screenshots/`, with Bench mode at phone size as a fifth:

1. Home page, with the handout beside the same step in LabSide.
2. Review stage, with the teacher's sentence beside each step.
3. Bench mode on step 4 of the Vitamin C test, with the safety warning showing.
4. `/watch-test` showing "Change detected."

Architecture diagram, also saved as `submission/architecture.png`:

```mermaid
flowchart LR
  H[Teacher's handout] --> D[On-device model]
  H --> C[Any chatbot]
  H --> S[Saved example]
  D --> K[Plain-code safety checks]
  C --> K
  S --> K
  K --> R[Student and teacher review]
  R --> B[Bench mode]
  B --> W[Color Watch: camera to sound]
```

## Project link

- Public link: https://labside.vercel.app
- Code: https://github.com/Sarthak-bit-coder/labside

- Demo video: https://youtu.be/4KEu8VAqTK4

## Development process

1. Wrote the specification and the safety rules.
2. Built the checks and color math first, with tests, before any screens.
3. Built the samples and Bench mode, then Color Watch with a simulated camera.
4. Designed the screens as a mockup, approved them, then built the pages.
5. Added chatbot mode, the on-device model and Describe.
6. Reviewed the code after each part and fixed the problems found.

The hardest problem, what we learned and what comes next are in `submission/devpost.md`.

**Not tested yet:** Color Watch has only been tested with a built-in animation and simulated camera
pictures, not with real liquid. No science teacher has checked the sample labs yet.

## Responsible AI

- **The AI is not trusted.** Code checks its output, and a person approves it.
- **Failures are shown.** A failed check is marked, never hidden.
- **The camera only reports.** Color Watch, the color finder and Describe never tell a student to add, stop or heat anything.
- **Private by default.** Camera pictures stay on the device. Before chatbot mode, the student is told
  that the handout goes to the chatbot they choose.
- **Honest labels.** Saved examples are labeled, and AI descriptions say "may be wrong."
- **Known limits.** Small models make mistakes, lighting can fool the camera, and the checks can miss an error.

## AI tools used

- **To build it:** Claude (Anthropic), through Claude Code, wrote most of the code, tests, page text and
  sample labs from the author's specification, helped with the plan and the design, and wrote this
  write-up. It also wrote the saved example guides. They did not come from the on-device model.
  It also wrote the scripts that made the demo video. The video's narration is an AI voice (Kokoro), not a real person.
- **Inside it:** Qwen2.5 1.5B Instruct and SmolVLM 256M Instruct, both Apache 2.0, running in the browser
  through WebLLM and Transformers.js.

TODO: read this section and correct anything that does not match how you worked.

## Two-minute video script

| Time | Show | Say |
|---|---|---|
| 0:00 | The step on the handout | "This lab says to stop when the blue-black color disappears. What if you can't see that?" |
| 0:12 | Home page | "LabSide turns the handout into one step at a time, and turns color into sound." |
| 0:22 | Open the Vitamin C test, Review stage | "This one is a saved example. With your own handout, AI splits it up, and plain code checks every step against the teacher's words." |
| 0:42 | A step marked "Check this step" | "In this AI reply, 20 was changed to 200 on purpose, as a test. LabSide caught it and shows the teacher's sentence." |
| 0:55 | Bench mode, keyboard only | "I'm using only the keyboard. The safety warning stays with its step." |
| 1:07 | Color Watch, sound on | "This is a built-in animation, not a real camera. Listen." Then stay quiet and let the tone rise to "change detected." |
| 1:35 | About page | "It's free, it has no accounts, and the camera picture never leaves the device." |
| 1:45 | Home page | "LabSide doesn't replace your teacher. It helps you do the lab yourself." |

The full shot list, setup steps and recording tips are in `submission/video.md`.
