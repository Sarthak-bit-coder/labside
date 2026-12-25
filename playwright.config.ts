import { defineConfig } from "@playwright/test";

// Every other website is unreachable, so the tests prove that the site works alone and never start a model download.
const BLOCK_OTHER_SITES = ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"];

// Tests the built site, so run "npm run build" first.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2,
  timeout: 60_000, // generous, because a busy computer makes long tests slow
  expect: { timeout: 3000 },
  // Uses the Edge that comes with Windows, so there is no browser to download.
  use: { actionTimeout: 10_000, channel: "msedge", launchOptions: { args: BLOCK_OTHER_SITES }, baseURL: "http://127.0.0.1:4173", permissions: ["clipboard-read", "clipboard-write"] },
  webServer: { command: "node scripts/serve.mjs", url: "http://127.0.0.1:4173", reuseExistingServer: true },
});
