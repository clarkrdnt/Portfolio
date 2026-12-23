import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  use: {
    baseURL: "http://127.0.0.1:5175",
    channel: process.env.PW_CHANNEL || "chrome",
    reducedMotion: "reduce",
  },
  webServer: {
    command:
      "npm run build && npm run preview -- --host 127.0.0.1 --port 5175 --strictPort",
    url: "http://127.0.0.1:5175",
  },
});
