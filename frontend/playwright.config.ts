import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 90000,
  use: {
    actionTimeout: 10000,
    baseURL:
      process.env.E2E_URL ||
      (process.env.BROWSER_BUILD_DIR
        ? "http://127.0.0.1:8195"
        : "http://127.0.0.1:8194"),
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
    viewport: { width: 1320, height: 900 },
  },
  webServer: process.env.E2E_URL
    ? undefined
    : {
        command: process.env.BROWSER_BUILD_DIR
          ? "python -m http.server 8195 --bind 127.0.0.1 --directory " +
            process.env.BROWSER_BUILD_DIR
          : "python ../scripts/test_server.py",
        url: process.env.BROWSER_BUILD_DIR
          ? "http://127.0.0.1:8195"
          : "http://127.0.0.1:8194/api/health",
        reuseExistingServer: false,
        timeout: 60000,
      },
});
