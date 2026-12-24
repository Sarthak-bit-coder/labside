import { expect, type Page, test } from "@playwright/test";
import { noProblems, noSidewaysScroll } from "./helpers";

/** A drawn picture stands in for the camera: a colored square on white. Spoken words are recorded, not played. */
async function pretendCamera(page: Page, voices = 1) {
  await page.addInitScript((count) => {
    const w = window as never as { color: string; asked: number; spoken: string[]; stream: MediaStream };
    Object.assign(w, { color: "rgb(60 150 70)", asked: 0, spoken: [] });
    speechSynthesis.getVoices = () => Array(count).fill({}) as SpeechSynthesisVoice[];
    speechSynthesis.speak = (u) => void w.spoken.push(u.text);
    navigator.mediaDevices.getUserMedia = async () => {
      w.asked++;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      setInterval(() => {
        ctx.fillStyle = "#f0f0f0";
        ctx.fillRect(0, 0, 300, 150);
        ctx.fillStyle = w.color;
        ctx.fillRect(100, 40, 100, 70);
      }, 50);
      return (w.stream = canvas.captureStream(15));
    };
  }, voices);
}
const state = (page: Page) => page.evaluate(() => {
  const w = window as never as { asked: number; spoken: string[]; stream?: MediaStream };
  return { asked: w.asked, spoken: w.spoken, live: w.stream?.getTracks().some((t) => t.readyState === "live") };
});

test("the color finder names what the camera sees and says it when asked", async ({ page }) => {
  await pretendCamera(page);
  await page.goto("/color");
  expect((await state(page)).asked).toBe(0);
  await page.getByRole("button", { name: "Turn on camera" }).click();
  await expect(page.getByRole("heading", { name: "Color finder" })).toBeFocused();
  await expect(page.getByText("green", { exact: true })).toBeVisible();
  await noProblems(page);
  await page.getByRole("button", { name: "Say the color" }).press("Enter");
  expect((await state(page)).spoken).toEqual(["The camera sees green"]);
  await expect(page.getByRole("status")).toBeEmpty(); // so a screen reader does not talk over the voice
  await page.evaluate(() => Object.assign(window, { color: "rgb(235 140 40)" }));
  await expect(page.getByText("orange", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  await noSidewaysScroll(page);
  await page.getByRole("button", { name: "Turn off camera" }).click();
  expect((await state(page)).live).toBe(false);
});

test("with no voice in the browser, a screen reader gets the color", async ({ page }) => {
  await pretendCamera(page, 0);
  await page.goto("/color");
  await page.getByRole("button", { name: "Turn on camera" }).click();
  await expect(page.getByText("green", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Say the color" }).click();
  await expect(page.getByRole("status")).toHaveText("The camera sees green");
});

test("the color finder opens on any step, and only one camera tool runs", async ({ page }) => {
  await pretendCamera(page);
  await page.goto("/lab");
  await page.getByRole("button", { name: "Open sample Vitamin C test" }).click();
  for (const name of ["Next: review the guide", "Next: find barriers", "Next: Bench mode"]) await page.getByRole("button", { name }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start the lab" }).click();
  const find = page.getByRole("button", { name: "What color is this?" });
  await find.click();
  await page.getByRole("button", { name: "Close color finder" }).click();
  await expect(find).toBeFocused();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
  await find.click();
  await page.getByRole("button", { name: "Turn on camera" }).click();
  await expect(page.getByText("green", { exact: true })).toBeVisible();
  await noProblems(page);
  await page.getByRole("button", { name: "Watch for this color" }).click();
  await expect(page.getByRole("heading", { name: "Color finder" })).toHaveCount(0);
  expect((await state(page)).live).toBe(false);
});

test("the color finder explains a blocked camera", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
  });
  await page.goto("/color");
  await page.getByRole("button", { name: "Turn on camera" }).click();
  await expect(page.getByText("The camera is blocked.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Turn on camera" })).toBeVisible();
});
