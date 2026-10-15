const { defineConfig } = require("@playwright/test");

const baseURL = process.env.TRIBU_FRONTEND_URL || "http://127.0.0.1:4173";

module.exports = defineConfig({
  testDir: "./tests/e2e",
  reporter: [["list"], ["json", { outputFile: "test-results/playwright-report.json" }]],
  use: {
    baseURL,
    browserName: "chromium",
    trace: "retain-on-failure",
    screenshot: "only-on-failure"
  },
  webServer: process.env.TRIBU_FRONTEND_URL ? undefined : {
    command: "python3 -m http.server 4173 --bind 127.0.0.1",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 10000
  }
});
