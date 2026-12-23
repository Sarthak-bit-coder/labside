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

/** Decides whether the page thinks this computer can run AI, whatever computer the tests run on. */
export const pretendGpu = (page: Page, works: boolean) =>
  page.addInitScript((works) => {
    const adapter = works ? { features: new Set(["shader-f16"]) } : null;
    Object.defineProperty(navigator, "gpu", { configurable: true, value: { requestAdapter: async () => adapter } });
  }, works);

/** Replaces the AI worker. It sends these messages when the page asks for something. */
export const pretendAi = (page: Page, messages: object[], wait = 50) =>
  page.addInitScript(([messages, wait]) => {
    (window as never as { Worker: unknown }).Worker = class {
      stopped = false;
      onmessage: ((e: { data: object }) => void) | null = null;
      postMessage(sent: object) {
        (window as never as { sent: object[] }).sent = [...((window as never as { sent?: object[] }).sent ?? []), sent];
        (messages as object[]).forEach((data, i) => setTimeout(() => this.stopped || this.onmessage?.({ data }), (i + 1) * (wait as number)));
      }
      terminate() {
        this.stopped = true;
      }
    };
  }, [messages, wait] as const);
