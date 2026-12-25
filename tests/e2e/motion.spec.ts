import { expect, type Page, test } from "@playwright/test";

/** Lists the animations that start when a button is pressed, by where they start from and the text they move. */
async function moves(page: Page, button: string) {
  // Let the last screen's animations end first. On a slow computer one could still be starting and be counted here.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((a) => a.finished)));
  await page.evaluate(() => {
    const w = window as never as { moved: { from: string; text: string }[] };
    w.moved = [];
    document.addEventListener("animationstart", (e) => {
      const el = e.target as HTMLElement;
      const effect = el.getAnimations()[0].effect as KeyframeEffect;
      w.moved.push({ from: String(effect.getKeyframes()[0].transform), text: el.innerText });
    });
  });
  await page.getByRole("button", { name: button, exact: true }).click();
  await page.waitForTimeout(400);
  return page.evaluate(() => (window as never as { moved: { from: string; text: string }[] }).moved);
}
async function openBench(page: Page) {
  await page.goto("/lab");
  await page.getByRole("button", { name: "Open sample Vitamin C test" }).click();
  for (const name of ["Next: review the guide", "Next: find barriers", "Next: Bench mode"]) await page.getByRole("button", { name }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start the lab" }).click();
}

test("steps slide the way the student moves, and safety warnings stay still", async ({ page }) => {
  await openBench(page);
  const next = await moves(page, "Next");
  expect(next).toHaveLength(1);
  expect(next[0].from).toBe("translate(20px)");
  expect(next[0].text).not.toContain("Safety:");
  const back = await moves(page, "Back");
  expect(back.map((m) => m.from)).toContain("translate(-20px)");
  await expect(page.getByRole("heading", { level: 2 })).toBeFocused();
});

test("with reduced motion, nothing moves", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openBench(page);
  expect(await moves(page, "Next")).toEqual([]);
  expect(await moves(page, "What color is this?")).toEqual([]);
});
