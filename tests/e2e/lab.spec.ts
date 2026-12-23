import { expect, type Page, test } from "@playwright/test";
import { noProblems, noSidewaysScroll } from "./helpers";
import { readFileSync } from "node:fs";

const press = async (page: Page, name: string | RegExp) => {
  await page.getByRole("button", { name, exact: typeof name === "string" }).focus();
  await page.keyboard.press("Enter");
};

test("a sample lab works from start to finish with only a keyboard", async ({ page }) => {
  await page.goto("/lab");
  await noProblems(page);
  await press(page, "Open sample Vitamin C test");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page.getByText("Saved example. No AI is running.")).toBeVisible();
  await noProblems(page);
  await press(page, "Next: review the guide");
  await expect(page.getByRole("heading", { level: 1, name: "Compare the guide" })).toBeFocused();
  await noProblems(page);
  await press(page, "Next: find barriers");
  await noProblems(page);
  await expect(page.getByLabel("Note for your teacher")).toHaveValue(/Step 2: Measure 20 mL/);
  await press(page, "Copy note");
  await expect(page.getByText("Note copied.")).toBeVisible();
  await press(page, "Next: Bench mode");

  await expect(page.getByRole("button", { name: "Start the lab" })).toBeDisabled();
  await noProblems(page);
  await page.getByRole("checkbox").focus();
  await page.keyboard.press("Space");
  await press(page, "Start the lab");

  for (let n = 1; n <= 6; n++) {
    await expect(page.getByRole("heading", { level: 2, name: `Step ${n}:` })).toBeFocused();
    if (n > 1) await expect(page.getByText("Iodine stains skin and clothing, and is harmful if swallowed.")).toBeVisible();
    if (n === 5) await page.getByLabel("Notes for step 5").fill("14 drops");
    await press(page, "Next");
  }
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  const [file] = await Promise.all([page.waitForEvent("download"), press(page, "Export lab record")]);
  expect(readFileSync((await file.path())!, "utf8")).toContain("Notes: 14 drops");
  await noProblems(page);
});

test("editing a step marks it, and a not-placed sentence can be added", async ({ page }) => {
  await page.goto("/lab");
  await page.getByRole("button", { name: "Open sample Vitamin C test" }).click();
  await page.getByRole("button", { name: "Next: review the guide" }).click();
  await page.getByRole("button", { name: "Edit step 2" }).click();
  await page.getByLabel("Your wording for step 2").fill("Measure the starch.");
  await noProblems(page);
  await page.getByRole("button", { name: "Save step 2" }).click();
  await expect(page.getByText("Check this step")).toHaveCount(1);
  await page.getByRole("button", { name: /Add as a step Your group/ }).click();
  await expect(page.getByRole("heading", { level: 3 }).last()).toContainText("Your group will compare");
});

test("notes survive going back to an earlier stage", async ({ page }) => {
  await page.goto("/lab");
  await page.getByRole("button", { name: "Open sample Vitamin C test" }).click();
  for (const name of ["Next: review the guide", "Next: find barriers", "Next: Bench mode"]) await page.getByRole("button", { name }).click();
  const start = async () => {
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Start the lab" }).click();
  };
  await start();
  await page.getByLabel("Notes for step 1").fill("ready");
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: "Next: Bench mode" }).click();
  await start();
  await expect(page.getByLabel("Notes for step 1")).toHaveValue("ready");
});

test("the timer pauses, extends and finishes with text", async ({ page }) => {
  await page.clock.install();
  await page.goto("/lab");
  await page.getByRole("button", { name: "Open sample Red cabbage" }).click();
  await page.getByLabel("Extra time on timers").check();
  for (const name of ["Next: review the guide", "Next: find barriers", "Next: Bench mode"]) await page.getByRole("button", { name }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start the lab" }).click();
  for (let i = 0; i < 8; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
  const timer = page.getByRole("region", { name: "Timer" });
  await expect(timer.getByText("2 minutes left")).toBeAttached();
  await noProblems(page);
  await freezeClock(page);
  await timer.getByRole("button", { name: "Start timer" }).click();
  await page.clock.runFor(30_000);
  await timer.getByRole("button", { name: "Pause" }).click();
  await page.clock.runFor(30_000);
  await expect(timer.getByText("1:30")).toBeVisible();
  await timer.getByRole("button", { name: "Add 1 minute" }).click();
  await expect(timer.getByText("2:30")).toBeVisible();
  await timer.getByRole("button", { name: "Resume" }).click();
  await page.clock.runFor(91_000);
  await expect(timer.getByRole("alert")).toHaveText("One minute left.");
  await page.clock.runFor(60_000);
  await expect(timer.getByRole("alert")).toHaveText("Time is up.");
});

/** Stops the pretend clock, which otherwise also ticks in real time and drifts on a slow computer. */
const freezeClock = async (page: Page) => page.clock.pauseAt(await page.evaluate(() => Date.now() + 5000));

async function openBench(page: Page, sample: string) {
  await page.goto("/lab");
  await page.getByRole("button", { name: `Open sample ${sample}` }).click();
  for (const name of ["Next: review the guide", "Next: find barriers", "Next: Bench mode"]) await page.getByRole("button", { name }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start the lab" }).click();
}

test("a running timer keeps going on other steps and on the last screen", async ({ page }) => {
  await page.clock.install();
  await openBench(page, "Red cabbage");
  await freezeClock(page);
  const next = page.getByRole("button", { name: "Next", exact: true });
  for (let i = 0; i < 8; i++) await next.click();
  await page.getByRole("button", { name: "Start timer" }).click();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.clock.runFor(30_000);
  await expect(page.getByRole("region", { name: "Timer for step 9" }).getByText("1:30")).toBeVisible();
  for (let i = 0; i < 3; i++) await next.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You reached the end of the lab");
  await page.clock.runFor(91_000);
  await expect(page.getByText("Step 9: Time is up.")).toBeVisible();
});

test("notes and the teacher note survive a visit to another page", async ({ page }) => {
  await openBench(page, "Vitamin C test");
  await page.getByLabel("Notes for step 1").fill("ready");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Before you start" })).toBeFocused();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByLabel("Note for your teacher").fill("My own words");
  await page.getByRole("button", { name: "Next: Bench mode" }).click();
  await page.getByRole("link", { name: "Try Color Watch" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Try Color Watch" })).toBeVisible();
  await page.getByRole("link", { name: "Start a lab" }).click();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel("Note for your teacher")).toHaveValue("My own words");
  await page.getByRole("button", { name: "Next: Bench mode" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start the lab" }).click();
  await expect(page.getByLabel("Notes for step 1")).toHaveValue("ready");
});

test("an open edit stays with its step, and focus is never lost", async ({ page }) => {
  await page.goto("/lab");
  await page.getByRole("button", { name: "Open sample Vitamin C test" }).click();
  await page.getByRole("button", { name: "Next: review the guide" }).click();
  await page.getByRole("button", { name: "Edit step 5" }).click();
  await page.getByLabel("Your wording for step 5").fill("Write down the drops.");
  await page.getByRole("button", { name: /Add as a step Iodine turns/ }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Steps", exact: true })).toBeFocused();
  await expect(page.getByLabel("Your wording for step 6")).toHaveValue("Write down the drops.");
  await page.getByRole("button", { name: "Save step 6" }).click();
  await expect(page.getByRole("button", { name: "Edit step 6" })).toBeFocused();
  await expect(page.getByRole("heading", { level: 3, name: /Step 5: Add vitamin C solution one drop/ })).toBeVisible();
});

test("every stage fits a 320 pixel screen, even with the largest text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/lab");
  await page.getByText("Display", { exact: true }).click();
  await page.getByLabel("Text size").selectOption("Largest");
  await page.getByLabel("More spacing").check();
  await page.getByLabel("High contrast").check();
  await noProblems(page);
  await page.getByText("Display", { exact: true }).click();
  await noSidewaysScroll(page);
  await page.getByRole("button", { name: "Open sample Osmosis" }).click();
  for (const name of ["Next: review the guide", "Next: find barriers", "Next: Bench mode"]) {
    await noSidewaysScroll(page);
    await page.getByRole("button", { name }).click();
  }
  await noSidewaysScroll(page);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start the lab" }).click();
  await noSidewaysScroll(page);
  for (const name of ["Back", "Repeat", "Next"])
    expect((await page.getByRole("button", { name, exact: true }).boundingBox())!.height).toBeGreaterThanOrEqual(64);
});
