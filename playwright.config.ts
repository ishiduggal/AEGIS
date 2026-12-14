import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: {
    baseURL: "http://127.0.0.1:8791",
    channel: process.env.CI ? undefined : "chrome",
  },
  webServer: [
    {
      command:
        "AEGIS_DATA=.testdata python -m uvicorn tests.browser_app:app --port 8791",
      url: "http://127.0.0.1:8791",
    },
  ],
});
