import { expect, type Page, test } from "@playwright/test";
import { noProblems } from "./helpers";


test("the simulated camera hears blue fade to colorless", async ({ page }) => {
  test.setTimeout(40_000);
  await page.goto("/watch-test");
  await expect(page.getByRole("heading", { name: "Color Watch: blue" })).not.toBeFocused();
  await noProblems(page);
  await page.getByRole("button", { name: "Turn on Color Watch" }).click();
  await expect(page.getByRole("heading", { name: "Color Watch: blue" })).toBeFocused();
  await expect(page.getByText("The camera sees: blue")).toBeVisible();
  // Record every polite announcement to check they are at least 3 seconds apart.
  await page.evaluate(() => {
    const region = document.querySelector('[aria-live="polite"]')!;
    const times: number[] = ((window as never as { times: number[] }).times = []);
    new MutationObserver(() => times.push(performance.now())).observe(region, { childList: true, characterData: true, subtree: true });
  });
  await page.getByRole("button", { name: "Set it in 3 seconds" }).click();
  await expect(page.getByText("Watching for the change")).toBeVisible({ timeout: 5000 });
  await noProblems(page);
  await expect(page.getByText("changing", { exact: true })).toBeVisible({ timeout: 6000 });
  await expect(page.getByText("almost there", { exact: true })).toBeVisible({ timeout: 12_000 });
  await expect(page.getByRole("alert").filter({ hasText: "Change detected" })).toBeAttached({ timeout: 12_000 });
  const times = await page.evaluate(() => (window as never as { times: number[] }).times);
  const gaps = times.slice(2).map((t, i) => t - times[i + 1]);
  expect(gaps.length).toBeGreaterThan(1);
  expect(Math.min(...gaps)).toBeGreaterThan(2900);
  await expect(page.getByRole("button", { name: "Set it in 3 seconds" })).toBeFocused();
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a saved sound-off choice is respected", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("labside-prefs", JSON.stringify({ sound: false })));
  await page.goto("/watch-test");
  await page.getByRole("button", { name: "Turn on Color Watch" }).click();
  await expect(page.getByRole("button", { name: "Mute sound" })).toHaveAttribute("aria-pressed", "true");
});

async function openWatch(page: Page) {
  await page.goto("/lab");
  await page.getByRole("button", { name: "Open sample Vitamin C test" }).click();
  for (const name of ["Next: review the guide", "Next: find barriers", "Next: Bench mode"]) await page.getByRole("button", { name }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start the lab" }).click();
  await expect(page.getByRole("button", { name: "Watch for this color" })).toHaveCount(0);
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Watch for this color" }).click();
  await expect(page.getByRole("heading", { name: "Color Watch: blue-black to colorless" })).toBeFocused();
}

test("a blocked camera is explained and the lab goes on", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
  });
  await openWatch(page);
  await noProblems(page);
  await page.getByRole("button", { name: "Turn on camera" }).click();
  await expect(page.getByText("The camera is blocked.")).toBeVisible();
  await page.getByRole("button", { name: "Close Color Watch" }).click();
  await expect(page.getByRole("button", { name: "Watch for this color" })).toBeFocused();
});

test("the camera is asked for only after a click, and turns off when the step changes", async ({ page }) => {
  // A drawn picture stands in for the camera.
  await page.addInitScript(() => {
    const w = window as never as { asked: MediaStreamConstraints[]; stream: MediaStream };
    w.asked = [];
    navigator.mediaDevices.getUserMedia = async (c) => {
      w.asked.push(c!);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      setInterval(() => {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 300, 150);
        ctx.fillStyle = "rgb(27 35 72)";
        ctx.fillRect(100, 40, 100, 70);
      }, 50);
      return (w.stream = canvas.captureStream(15));
    };
  });
  const state = () => page.evaluate(() => {
    const w = window as never as { asked: MediaStreamConstraints[]; stream?: MediaStream };
    return { asked: w.asked, live: w.stream?.getTracks().some((t) => t.readyState === "live") };
  });
  await openWatch(page);
  expect((await state()).asked).toEqual([]);
  await page.getByRole("button", { name: "Turn on camera" }).click();
  await expect(page.getByText("The camera sees: blue-black")).toBeVisible();
  expect((await state()).asked[0]).toMatchObject({ audio: false, video: { facingMode: { ideal: "environment" } } });
  await page.getByRole("button", { name: "Set starting color" }).click();
  await expect(page.getByText("Watching for the change")).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  expect((await state()).live).toBe(false);
});
