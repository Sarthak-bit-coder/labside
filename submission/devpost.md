# Devpost entry

Paste each section into the matching box on Devpost. The video link is still a TODO.

## Project name

LabSide

## Tagline

A free bench guide that turns a lab handout into one step at a time and color changes into sound, so blind, low-vision and colorblind students can run the lab themselves.

## Inspiration

Many lab steps say "stop when the color disappears." If you are blind, have low vision or are colorblind, that step can mean waiting for someone else to tell you what happened. You are in the lab, but someone else is running it.

LabSide is meant to let that student do the step themselves, with their teacher's instructions still in charge.

## What it does

- **One step at a time.** LabSide turns a teacher's handout into a guide with large text, big buttons, timers and notes. It works with only a keyboard.
- **Color becomes sound.** When a step depends on a color, Color Watch measures the liquid with the camera. A tone rises as it gets closer to the expected color, and then LabSide says and shows "Change detected."
- **What color is this?** Point the camera at something and LabSide names the color out loud.
- **Safety stays put.** Warnings are copied word for word and shown with their step. If a warning's step is unclear, it shows on every step.
- **The lab never changes.** LabSide does not add, remove, reorder or merge steps. The student and teacher review the guide before the lab starts.

**Who it could help:** students who can do the lab work but cannot see the color it depends on. It is free, needs no account, and runs in a web browser. No disabled students have tested it yet, so this is what it is designed to do, not a measured result.

## How we built it

I planned and directed LabSide on my own. Claude, through Claude Code, wrote most of the code, the tests, the page text and the sample labs from my specification.

- **A static website** made with Next.js, React and TypeScript. There is no server code, so handouts and camera pictures are never sent to us.
- **AI suggests, plain code checks.** AI splits the handout into steps. It can be a small model in the browser (Qwen2.5 1.5B, run by WebLLM) or any chatbot, by copy and paste. Plain code then checks that each step comes from a handout sentence and that its numbers, units, words and word order match. If a check fails, the student sees the teacher's own sentence, marked "Check this step."
- **Color Watch uses no AI.** It averages the pixels in the middle of the picture, corrects for the room's light using something white in view, and converts the color to CIELAB, a color space built to match how people see differences. Then it measures how far the color has moved toward the target.
- **An optional picture model** (SmolVLM 256M, run by Transformers.js) describes one still picture. Plain code removes any color it names, and any advice.

**How the work went:** I wrote the specification and safety rules first. The checks and color math were built next, with tests, before any screens. Then came the samples, Bench mode and Color Watch, a mockup of the design, the finished pages, and the AI modes. The code was reviewed after each part.

## Challenges we ran into

**The hardest problem was using a small AI model without trusting it.** In a real test, the model that runs in the browser skipped sentences and missed color changes when it read several sentences at once. In a lab, a skipped sentence could be a skipped step. Two changes fixed this:

- The model now reads one sentence at a time, and only does small jobs: sorting the sentence, splitting it if it holds two or three actions, and noting what is hard to do without seeing. Plain code handles the title, materials, wording and color changes.
- Every guide goes through the same safety checks, so any mistake they catch is shown, not hidden. In a later test, the model turned the red cabbage handout into 12 steps in the right order.

Testing found other problems too:

- When we tested the picture model on drawings, it called yellow, green and brown liquid "blue." LabSide now removes any color the model names and shows the measured color instead.
- The on-device text model is slow. One handout took several minutes on a laptop with built-in graphics, and the graphics chip sometimes stopped partway. Chatbot mode and saved examples avoid this.
- The first version of the color names called many browns "yellow" or "orange," and called pure blue "purple." The names were tuned with the public xkcd color survey, and now 355 of the 385 survey colors we compared match.

**Not tested yet:** Color Watch has only been tested with a built-in animation and simulated camera pictures. It has not been tried with real liquid, so we do not know yet how well it works under lab lighting.

## Accomplishments that we're proud of

- If the AI changes 20 mL to 200 mL, LabSide catches it and shows the teacher's sentence.
- 109 unit tests and 32 browser tests pass. They include running a sample lab from start to finish with only a keyboard.
- The automated accessibility checks (axe) find no problems on any page. That does not prove the site fully meets WCAG, the web accessibility standard.
- The whole project uses no paid services.

## What we learned

- **Give a small AI small jobs.** One sentence at a time worked better than a whole handout.
- **Check AI with something that is not AI.** Plain code can prove that a number matches the handout. Asking another AI could not.
- **Measure when you can.** The picture model got colors wrong, and simple math on the pixels did not need a model at all.
- **Automated accessibility checks are only a start.** They cannot tell whether a page is comfortable to use with a screen reader. A person has to find that out.

## What's next

1. Try Color Watch with real liquid in a real lab room, starting with water and food coloring, and fix what goes wrong.
2. Ask a science teacher to check the three sample labs. None has checked them yet.
3. Test with screen readers on a computer and a phone.
4. Ask blind, low-vision and colorblind students what works and what gets in their way, and change LabSide to match.

## Responsible AI

- **The AI is not trusted.** Code checks its output, and a person approves the guide.
- **Failures are shown.** A failed check is marked, never hidden. Handout sentences that no step uses are listed.
- **The camera only reports.** It never tells a student to add, stop or heat anything.
- **Private by default.** Camera pictures stay on the device. Before chatbot mode, the student is told that the handout goes to the chatbot they choose.
- **Honest labels.** Saved examples say that no AI is running. AI descriptions say "may be wrong."
- **Known limits.** Small models make mistakes, lighting can fool the camera, and the checks can miss an error. LabSide cannot tell you that a lab is safe.

**AI used to build it:** Claude, through Claude Code, wrote most of the code, tests, page text and sample labs, helped with the plan and design, and wrote this entry, including the challenges and lessons, from the project's code, tests and records. The saved example guides were written by Claude, not by the on-device model. Claude also wrote the scripts that made the demo video, and the video's narration is an AI voice (Kokoro), not a real person.

**AI used inside it:** Qwen2.5 1.5B Instruct and SmolVLM 256M Instruct, both Apache 2.0, running in the browser.

All libraries, models and sources are listed in `CREDITS.md` in the repository.

## Built with

next.js, react, typescript, zod, webllm, webgpu, transformers.js, qwen, smolvlm, playwright, vitest, axe-core, vercel

## Links

- Website: https://labside.vercel.app
- Code: https://github.com/Sarthak-bit-coder/labside
- Video: TODO

## Pictures to upload

1. `submission/screenshots/1-home.png`: the same step on the handout and in LabSide
2. `submission/screenshots/2-review.png`: each step beside the teacher's sentence
3. `submission/screenshots/3-bench-step-4.png`: Bench mode with its safety warning
4. `submission/screenshots/4-change-detected.png`: Color Watch on the built-in animation, not a real camera
5. `submission/screenshots/5-bench-phone.png`: Bench mode at phone size
6. `submission/architecture.png`: how the parts fit together
