import { expect, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { checkGuide } from "../../lib/guide/checks";
import { noProblems, noSidewaysScroll, pretendAi, pretendGpu } from "./helpers";

// No model runs here. These tests check everything around the models.
const handout = readFileSync("samples/vitamin-c.txt", "utf8");
const guide = checkGuide(handout, JSON.parse(readFileSync("samples/vitamin-c.json", "utf8")));

async function openDevice(page: Page) {
  await page.goto("/lab");
  await expect(page.getByText("Works in this browser.")).toBeVisible();
  await page.getByLabel("Paste the text here").fill(handout);
  await page.getByRole("button", { name: "Make my bench guide" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Make the guide on this device" })).toBeFocused();
}
async function openCamera(page: Page) {
  await page.goto("/watch-test");
  await page.getByRole("button", { name: "Turn on Color Watch" }).click();
  await expect(page.getByText("The camera sees: blue")).toBeVisible();
}

test("without WebGPU, the page says so and offers the other ways", async ({ page }) => {
  await pretendGpu(page, false);
  await page.goto("/lab");
  await expect(page.getByText("This browser cannot run it, so use a chatbot or a sample lab.")).toBeVisible();
  await expect(page.getByRole("radio", { name: "On this device" })).toBeDisabled();
  await expect(page.getByRole("radio", { name: "With any chatbot" })).toBeChecked();
  await noProblems(page);
  await openCamera(page);
  await expect(page.getByText("Not available on this device.")).toBeVisible();
});

test("on-device mode shows progress and reaches the review", async ({ page }) => {
  await pretendGpu(page, true);
  await pretendAi(page, [{ type: "loading", percent: 40 }, { type: "reading", done: 5, total: 10 }, { type: "guide", guide }], 1500);
  await openDevice(page);
  await expect(page.getByText("downloads about 880 MB")).toBeVisible();
  await noProblems(page);
  await page.getByRole("button", { name: "Download and start" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Getting the AI ready." })).toBeFocused();
  await expect(page.getByText("40%", { exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Getting the AI ready. 25 percent.");
  await expect(page.getByRole("heading", { level: 2, name: "Reading your handout." })).toBeVisible();
  await expect(page.getByText("Made by AI on this device.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("replacing a lab with notes is asked once, before the AI starts", async ({ page }) => {
  await pretendGpu(page, true);
  await pretendAi(page, [{ type: "guide", guide }]);
  await page.goto("/lab");
  await page.getByRole("button", { name: "Open sample Osmosis" }).click();
  for (const name of ["Next: review the guide", "Next: find barriers"]) await page.getByRole("button", { name }).click();
  await page.getByLabel("Note for your teacher").fill("Keep me");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByLabel("Paste the text here").fill(handout);
  await page.getByRole("button", { name: "Make my bench guide" }).click();
  let asked = 0;
  page.on("dialog", (d) => (asked++ ? d.accept() : d.dismiss()));
  await page.getByRole("button", { name: "Download and start" }).click();
  await expect(page.getByRole("button", { name: "Download and start" })).toBeVisible();
  await page.getByRole("button", { name: "Download and start" }).click();
  await expect(page.getByText("Made by AI on this device.")).toBeVisible();
  expect(asked).toBe(2);
});

test("on-device mode can be cancelled", async ({ page }) => {
  await pretendGpu(page, true);
  await pretendAi(page, [...Array(9).fill({ type: "loading", percent: 10 }), { type: "guide", guide }], 800);
  await openDevice(page);
  await page.getByRole("button", { name: "Download and start" }).click();
  await expect(page.getByText("10%", { exact: true })).toBeVisible();
  await noProblems(page);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Download and start" })).toBeFocused();
  await page.waitForTimeout(8000); // past the moment the pretend guide would have arrived
  await expect(page.getByRole("heading", { level: 1, name: "Make the guide on this device" })).toBeVisible();
});

test("the real text worker starts, and a blocked download is explained", async ({ page }) => {
  await pretendGpu(page, true);
  await openDevice(page);
  await page.getByRole("button", { name: "Download and start" }).click();
  await expect(page.getByText("The AI could not be loaded.")).toBeVisible({ timeout: 15_000 });
  await noProblems(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await noSidewaysScroll(page);
  await page.getByRole("button", { name: "Use a chatbot instead" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Use any chatbot" })).toBeFocused();
});

test("the real picture worker starts, and a blocked download is explained", async ({ page }) => {
  await pretendGpu(page, true);
  await openCamera(page);
  await page.getByRole("button", { name: "Describe what I see" }).click();
  await expect(page.getByText("The AI could not describe the picture.")).toBeVisible({ timeout: 15_000 });
});

test("a description is labeled, cleaned and shown beside the measured color", async ({ page }) => {
  await pretendGpu(page, true);
  await pretendAi(page, [{ type: "loading", percent: 50 }, { type: "text", text: "The liquid is yellow. A beaker is on a card. You should add more drops." }]);
  await openCamera(page);
  await page.getByRole("button", { name: "Describe what I see" }).click();
  await expect(page.getByText("AI description: may be wrong. Check with a partner or teacher for anything that matters.")).toBeVisible();
  await expect(page.getByText("A beaker is on a card.", { exact: true })).toBeVisible();
  await expect(page.getByText("Color measured by LabSide, without AI: blue")).toBeVisible();
  await expect(page.getByText("add more drops")).toHaveCount(0);
  await expect(page.getByText("yellow")).toHaveCount(0); // the AI got the color wrong, so it must not be shown
  await noProblems(page);
  // The AI must not be told the expected color, or it may repeat it.
  expect(await page.evaluate(() => (window as never as { sent: { prompt: string }[] }).sent[0].prompt)).not.toMatch(/colorless|blue/);
});
