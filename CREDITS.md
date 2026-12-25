# Credits

## Generative AI use

- Claude (Anthropic), through Claude Code, wrote most of the code, tests and page text from the author's
  written specification, and helped with the plan and the design mockup. It also wrote the hackathon
  write-up and video plan, took the screenshots and made the diagram in `submission/`.
- Claude also wrote the scripts in `scripts/video/` that film, draw and join the demo video.
  Its narration is an AI voice (Kokoro), not a real person.
- The three sample handouts in `samples/*.txt` were written by Claude for this project.
  No science teacher has checked them yet.
  TODO: have a science teacher check them, and record who and when.
- The saved guides in `samples/*.json` were also written by Claude. They were not produced by the
  on-device model. The site labels them "Saved example."

## Libraries

- Next.js, React (MIT)
- Zod (MIT)
- WebLLM, `@mlc-ai/web-llm` (Apache 2.0): runs the text model in the browser
- Transformers.js, `@huggingface/transformers` (Apache 2.0), with ONNX Runtime Web (MIT): runs the picture model
- Development only: TypeScript and Playwright (Apache 2.0), Vitest (MIT), axe-core (MPL 2.0)

## Demo video tools

- FFmpeg (GPL 3.0, the Gyan.dev build): joins the picture, sound and captions
- Blender 4.2 LTS (GPL): draws the title card, the illustration and the end card
- Playwright and Microsoft Edge: film the live site
- Kokoro-82M, hexgrad (Apache 2.0), in the ONNX build from onnx-community, run by `kokoro-js` (Apache 2.0): the AI voice

## AI models

Downloaded by the visitor's browser, and only after they press the button.

- Qwen2.5-1.5B-Instruct, Alibaba Cloud's Qwen team (Apache 2.0), in the build made by MLC AI
- SmolVLM-256M-Instruct, Hugging Face (Apache 2.0)

## Font

- Atkinson Hyperlegible, Braille Institute (SIL Open Font License), served from this site.

## Methods

- CIELAB color space (CIE 1976), using the standard sRGB conversion with a D65 white point.
- Color names tuned and tested with the xkcd color survey (CC0): https://xkcd.com/color/rgb/
