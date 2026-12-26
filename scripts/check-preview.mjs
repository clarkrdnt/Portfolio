// Exercise resources whose URLs are assembled only after JavaScript runs.
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = await preview({
  mode: "pages",
  preview: { host: "127.0.0.1", port: 5186 },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.PW_CHANNEL || "chrome",
  });
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.goto(server.resolvedUrls.local[0] + "#home");
  const textures = page.locator(".space .celestial img");
  await expect(textures).toHaveCount(2);
  for (const img of await textures.all()) {
    await expect(img).toHaveAttribute(
      "src",
      /^\/Portfolio\/(saturn|whirlpool)\.webp$/,
    );
    await img.evaluate((el) => el.decode());
  }
  await page.getByRole("button", { name: "Replay intro" }).click();
  await expect(page.locator(".merger audio")).toHaveAttribute(
    "src",
    "/Portfolio/merger.m4a",
  );
  await page.getByRole("button", { name: "Skip intro" }).click();
  for (const name of ["AeroDrop", "SafeDegrees", "SynithAI"]) {
    const article = page.getByRole("article", { name });
    await article.getByRole("button", { name: /Watch explainer/ }).click();
    await expect
      .poll(() => article.locator("video").evaluate((el) => el.readyState))
      .toBeGreaterThan(0);
    await article.getByRole("button", { name: /Back to photos/ }).click();
  }
  // OJT is a home-page starter. Project sections have different shortcuts.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.getByRole("dialog", { name: "???", exact: true });
  await chat.getByRole("button", { name: "Voice off" }).click();
  await expect(chat).not.toContainText("Kore speaking");
  const ojt = chat.getByRole("button", { name: /available for OJT/ });
  await expect(ojt).toBeVisible();
  const [recording] = await Promise.all([
    page.waitForResponse("**/Portfolio/kore/ojt.mp3*", { timeout: 8000 }),
    ojt.click(),
  ]);
  expect(recording.ok()).toBe(true);
  await expect(chat.locator(".reply")).toContainText("open to");
  await expect(chat).not.toContainText("Kore speaking");
  await chat.getByRole("button", { name: "Voice on" }).click();
  await expect(chat.locator(".reply")).toContainText("required hours");
  expect(errors).toEqual([]);
  console.log(
    "Verified the Pages preview, sky textures, intro audio path, all three videos and Kore playback.",
  );
} finally {
  await browser?.close();
  await server.close();
}
