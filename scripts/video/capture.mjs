// Films the live site, one recording per shot, into submission/video/raw/.
// Usage: node scripts/video/capture.mjs        films every shot
//        node scripts/video/capture.mjs 3 5    films shots 3 and 5
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const SITE = "https://labside.vercel.app";
const RAW = "submission/video/raw";
const SIZE = { width: 1920, height: 1080 };
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

/** Moves the mouse smoothly to the middle of something on the page. */
async function pointAt(page, target, seconds = 0.9) {
  const box = await target.boundingBox();
  const to = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const from = page.mouseAt ?? { x: 1500, y: 900 };
  const start = Date.now();
  for (let t = 0; t < 1; ) {
    t = Math.min(1, (Date.now() - start) / (seconds * 1000));
    const eased = t * t * (3 - 2 * t);
    await page.mouse.move(from.x + (to.x - from.x) * eased, from.y + (to.y - from.y) * eased);
    await wait(0.015);
  }
  page.mouseAt = to;
}
async function click(page, target) {
  await pointAt(page, target);
  await wait(0.3);
  await target.click();
}
const button = (page, name) => page.getByRole("button", { name, exact: true });

/** Scrolls smoothly until the target is `gap` pixels from the top of the picture. */
const scrollTo = (page, target, gap, seconds) =>
  target.evaluate((el, [gap, ms]) => new Promise((done) => {
    const from = scrollY;
    // Page zoom changes how far one scrolled pixel moves the picture, so measure it.
    const top = el.getBoundingClientRect().top;
    scrollBy(0, 1);
    const perPixel = top - el.getBoundingClientRect().top || 1;
    const distance = (top - gap) / perPixel;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / Math.max(ms, 1)));
      scrollTo(0, from + distance * t * t * (3 - 2 * t));
      if (t < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  }), [gap, seconds * 1000]);

/**
 * The recording does not start at the same moment as our clock. So each one opens with a pink
 * flash and then plain white (trimmed off later), and this finds the second when the white starts.
 * It looks for white, not pink, because the first frames sometimes decode as gray.
 */
async function flashEnd(browser, file) {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(resolve(file)).href);
  const found = await page.evaluate(async () => {
    const video = document.querySelector("video");
    video.pause();
    const canvas = document.createElement("canvas");
    const picture = canvas.getContext("2d", { willReadFrequently: true });
    let sawFlash = false;
    for (let t = 0; t < 8; t += 0.04) {
      await new Promise((done) => { video.onseeked = done; video.currentTime = t; });
      picture.drawImage(video, 0, 0, 1, 1);
      const white = Math.min(...picture.getImageData(0, 0, 1, 1).data) > 252;
      if (sawFlash && white) return t;
      sawFlash ||= !white;
    }
    return null;
  });
  await page.close();
  if (found === null) throw new Error(`No flash found in ${file}, so its times cannot be trusted.`);
  return found;
}

async function openSample(page) {
  await page.goto(`${SITE}/lab`);
  await button(page, "Open sample Vitamin C test").click();
  await button(page, "Next: review the guide").click();
}

// Each shot sets itself up, calls mark("start") when the useful part begins, and holds still at the end.
const SHOTS = {
  async 1(page, mark) {
    await page.goto(SITE);
    await scrollTo(page, page.getByRole("heading", { name: "On the handout" }), 110, 0);
    await wait(1);
    mark("start");
    await wait(2);
    await pointAt(page, page.locator("mark"), 1.2);
    await wait(8);
    mark("LabSide side");
    await pointAt(page, page.getByText("Change to watch for").first(), 1.2);
    await wait(12);
  },
  async 2(page, mark) {
    await openSample(page);
    await scrollTo(page, page.getByRole("heading", { name: "Steps", exact: true }), 60, 0);
    await wait(1);
    mark("start");
    await wait(4);
    await scrollTo(page, page.getByText("Pour the mixture down the sink", { exact: false }).first(), 700, 10);
    await wait(8);
  },
  async 3(page, mark) {
    await page.goto(`${SITE}/lab`);
    await wait(1.5);
    mark("setup");
    const handout = page.getByLabel("Paste the text here");
    await click(page, handout);
    await handout.fill(readFileSync("samples/vitamin-c.txt", "utf8"));
    await wait(2);
    const chatbot = page.getByRole("radio", { name: /With any chatbot/ });
    await chatbot.scrollIntoViewIfNeeded();
    await click(page, chatbot);
    await click(page, button(page, "Make my bench guide"));
    const reply = page.getByLabel("Paste the reply here");
    await scrollTo(page, reply, 250, 0.8);
    await click(page, reply);
    await reply.fill(readFileSync("submission/video-demo-reply.json", "utf8"));
    await wait(2);
    await click(page, button(page, "Check this reply"));
    await wait(1);
    await button(page, "Next: review the guide").click();
    const flag = page.getByText("Check this step", { exact: true });
    await scrollTo(page, page.getByRole("heading", { name: "Steps", exact: true }), 60, 0);
    await wait(1);
    mark("start");
    await wait(2);
    await pointAt(page, flag);
    await wait(14);
  },
  async 4(page, mark) {
    await openSample(page);
    for (const name of ["Next: find barriers", "Next: Bench mode"]) await button(page, name).click();
    await page.getByRole("checkbox").check();
    await button(page, "Start the lab").click();
    for (let i = 0; i < 2; i++) await button(page, "Next").click();
    await page.getByRole("heading", { name: /step 3 of/ }).focus();
    await page.evaluate(() => scrollTo(0, 0)); // the whole step fits from the top of the page
    await wait(1);
    mark("start");
    await wait(2);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      await wait(0.7);
      if (await button(page, "Next").evaluate((el) => el === document.activeElement)) break;
    }
    await wait(0.8);
    await page.keyboard.press("Enter");
    mark("step 4");
    await page.getByRole("heading", { name: /step 4 of/ }).waitFor();
    await wait(10);
  },
  async 5(page, mark) {
    await page.goto(`${SITE}/watch-test`);
    await scrollTo(page, page.locator("canvas").first(), -215, 0);
    await wait(1);
    mark("start");
    await wait(1.5);
    await click(page, button(page, "Turn on Color Watch"));
    await wait(0.6);
    // The app moves to its own heading here. Scroll back so the beaker is in the picture too.
    await scrollTo(page, page.locator("canvas").first(), -215, 0.8);
    await wait(2);
    // Write down the reading about 10 times a second, so tone.mjs can rebuild the sound.
    await page.evaluate(() => {
      window.readings = [];
      setInterval(() => {
        const bar = document.querySelector("progress");
        if (bar) window.readings.push({ at: Date.now(), percent: bar.value, detected: Boolean([...document.querySelectorAll("p")].find((p) => /^change detected$/i.test(p.textContent) && !p.className.includes("srOnly"))) });
      }, 100);
    });
    await click(page, button(page, "Set starting color"));
    mark("tone starts");
    await pointAt(page, page.getByText("The animation above, with no camera")); // out of the way of the reading
    await page.getByText("change detected", { exact: true }).first().waitFor({ timeout: 40_000 });
    mark("change detected");
    await wait(4);
    return page.evaluate(() => window.readings);
  },
  async 6(page, mark) {
    await page.goto(`${SITE}/about`);
    await wait(1);
    mark("start");
    await wait(1);
    await scrollTo(page, page.getByRole("heading", { name: "Your privacy" }), 160, 2);
    await wait(12);
  },
  async 7(page, mark) {
    await page.goto(SITE);
    await wait(1);
    mark("start");
    await wait(12);
  },
};

mkdirSync(RAW, { recursive: true });
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS);
// A fresh profile: no accounts, bookmarks or history. The window is hidden, so the real mouse cannot get in the shot.
const browser = await chromium.launch({ channel: "msedge", args: ["--mute-audio", "--allow-file-access-from-files"] });
for (const shot of wanted) {
  const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1, recordVideo: { dir: RAW, size: SIZE } });
  await context.addInitScript({ path: "scripts/video/overlay.js" });
  const page = await context.newPage();
  await page.evaluate(() => { document.documentElement.style.background = "#ff00ff"; });
  await wait(3); // the recorder can take over a second to start
  await page.evaluate(() => { document.documentElement.style.background = "#ffffff"; });
  const began = Date.now(); // the moment the flash ends
  await wait(0.5);
  const marks = {};
  const readings = await SHOTS[shot](page, (name) => { marks[name] = (Date.now() - began) / 1000; });
  marks.end = (Date.now() - began) / 1000;
  await context.close();
  const file = `${RAW}/shot-${shot}.webm`;
  rmSync(`${RAW}/shot-${shot}.json`, { force: true }); // never keep old times beside new footage
  renameSync(await page.video().path(), file);
  // From here on, every time is a second in the footage.
  const offset = await flashEnd(browser, file);
  for (const name in marks) marks[name] += offset;
  writeFileSync(`${RAW}/shot-${shot}.json`, JSON.stringify(marks, null, 2));
  if (readings) writeFileSync(`${RAW}/watch-progress.json`, JSON.stringify(readings.map((r) => ({ ...r, at: (r.at - began) / 1000 + offset })), null, 1));
  console.log(`shot ${shot}:`, JSON.stringify(marks));
}
await browser.close();
