import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Runs the axe accessibility checks. */
export async function noProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  // axe opens a second tab, which leaves this one in the background with its timers paused.
  await page.bringToFront();
  expect(violations).toEqual([]);
}

export const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
