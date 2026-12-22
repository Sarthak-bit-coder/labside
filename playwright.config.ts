import { defineConfig } from "@playwright/test";

// Tests the built site, so run "npm run build" first.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  expect: { timeout: 3000 },
  // Uses the Edge that comes with Windows, so there is no browser to download.
  use: { actionTimeout: 3000, channel: "msedge", baseURL: "http://127.0.0.1:4173", permissions: ["clipboard-read", "clipboard-write"] },
  webServer: { command: "node scripts/serve.mjs", url: "http://127.0.0.1:4173", reuseExistingServer: true },
});
