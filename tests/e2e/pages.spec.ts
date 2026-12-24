import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { noProblems, noSidewaysScroll, pretendGpu } from "./helpers";

const handout = readFileSync("samples/vitamin-c.txt", "utf8");
const reply = `Here you go!\n\`\`\`json\n${readFileSync("samples/vitamin-c.json", "utf8")}\n\`\`\``;

for (const path of ["/", "/about", "/color"]) {
  test(`${path} passes axe, has one h1 and fits a 320 pixel screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await noProblems(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.getByText("Display", { exact: true }).click();
    await page.getByLabel("Text size").selectOption("Largest");
    await page.getByLabel("High contrast").check();
    await noSidewaysScroll(page);
    await noProblems(page);
  });
}

test("the home page shows the real step with its warning", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 3, name: /^Step 4: Add vitamin C solution one drop at a time/ })).toBeVisible();
  await expect(page.getByText("Safety: Iodine stains skin")).toBeVisible();
});

test.beforeEach(({ page }) => pretendGpu(page, false));

test("a handout that is empty or too long is refused, not cut", async ({ page }) => {
  await page.goto("/lab");
  const box = page.getByLabel("Paste the text here");
  await page.getByRole("button", { name: "Make my bench guide" }).click();
  await expect(page.getByText("Paste your handout first.")).toBeVisible();
  await expect(box).toBeFocused();
  await box.fill("a".repeat(15_010));
  await page.getByRole("button", { name: "Make my bench guide" }).click();
  await expect(page.getByText("This handout is 10 characters too long.")).toBeVisible();
  await expect(box).toHaveValue("a".repeat(15_010));
  await noProblems(page);
});

test("chatbot mode goes from handout to review, and keeps a draft", async ({ page }) => {
  await page.goto("/lab");
  await page.getByLabel("Paste the text here").fill(handout);
  await page.getByRole("button", { name: "Make my bench guide" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Use any chatbot" })).toBeFocused();
  await noProblems(page);
  await page.getByRole("button", { name: "Copy prompt" }).click();
  await expect(page.getByText("Prompt copied.")).toBeVisible();
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, "")).toContain("Iodine stains skin and clothing");

  const box = page.getByLabel("Paste the reply here");
  await box.fill(reply.slice(0, 500));
  await page.getByRole("button", { name: "Check this reply" }).click();
  await expect(page.getByText("The reply is cut off or damaged.")).toBeVisible();
  await expect(box).toBeFocused();
  await noProblems(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await noSidewaysScroll(page);

  await box.fill(reply);
  await page.getByRole("link", { name: "About" }).click();
  await page.getByRole("link", { name: "Start a lab" }).click();
  await expect(box).toHaveValue(reply);
  await page.getByRole("button", { name: "Check this reply" }).click();
  await expect(page.getByText("Made with a chatbot you chose.")).toBeVisible();
  await page.getByRole("button", { name: "Next: review the guide" }).click();
  await expect(page.getByText("Check this step")).toHaveCount(0);
});

test("the student can skip AI and use the original sentences", async ({ page }) => {
  await page.goto("/lab");
  await page.getByLabel("Paste the text here").fill(handout);
  await page.getByRole("button", { name: "Make my bench guide" }).click();
  await page.getByRole("button", { name: "Skip AI" }).click();
  await expect(page.getByText("Original sentences. No AI was used.")).toBeVisible();
  await page.getByRole("button", { name: "Next: review the guide" }).click();
  await expect(page.getByText("No AI was used, so this is the original sentence.").first()).toBeVisible();
});
