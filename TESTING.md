# Manual testing checklist

Automated tests cannot tell whether the site is comfortable to use. Do these by hand before submitting.
Write the date, device and result beside each one.

## NVDA on Windows (free from nvaccess.org)

- [ ] Home: press H to move by heading. There is one level 1 heading, and the order makes sense.
- [ ] Tab from the top. The first stop is "Skip to main content," and it works.
- [ ] Open the Vitamin C test. Each stage reads its heading when it opens.
- [ ] Bench mode: Next reads the new step number and instruction, once.
- [ ] A safety warning is easy to find on its step.
- [ ] `/watch-test`: play the fade. Updates come no faster than every 3 seconds, and "Change detected" interrupts.
- [ ] The tone does not drown out NVDA. Mute works.

## VoiceOver on an iPhone

- [ ] Swipe through Bench mode. Every button says what it does.
- [ ] Color Watch asks for the camera only after you press the button, and uses the back camera.
- [ ] The tone plays. (Check the ring/silent switch.)

## 400% zoom

- [ ] In a window 1280 pixels wide, zoom to 400% on every page. Nothing needs sideways scrolling.
- [ ] Display > Largest text, More spacing and High contrast all work together.

## Motion

- [ ] Turn on "reduce motion" in the device settings. Steps change at once, and nothing slides or sweeps.

## Color Watch with real liquid

- [ ] Water and food coloring first, then the vitamin C test with your teacher.
- [ ] Try it in the real lab room. Note the lighting, and what went wrong.
- [ ] Walk in front of the light. It should not say "change detected."

## What color is this?

- [ ] Point it at things whose color you know: paper, food coloring, a pH strip, a brown bottle.
- [ ] Try it under the lab room's lights, with and without white paper in view.
- [ ] "Say the color" is heard once, with a screen reader on and off.

## On-device AI (needs a computer with WebGPU)

- [ ] Paste a handout, choose "On this device," and wait for the review.
- [ ] Count the steps against the handout, and look for "Check this step" and "Not placed in a step."
- [ ] Press Cancel during the download, then start again.
- [ ] Describe what I see: try a blue liquid, a clear liquid, a dark room and a shaky camera.

## Chatbot mode

- [ ] Try the prompt with a real chatbot and paste the reply back.

## Before submitting

- [ ] Lighthouse on the public link, for every page.
- [ ] A science teacher read all three sample handouts. TODO: who and when.
