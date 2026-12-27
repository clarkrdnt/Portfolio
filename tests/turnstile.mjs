// Exercise the production chat on loopback, with no external verification or API calls.
import { build, preview } from "vite";
import { chromium, expect } from "@playwright/test";
const config = {
  logLevel: "error",
  build: { outDir: ".preview/turnstile" },
  define: { "import.meta.env.VITE_CHAT_ENDPOINT": JSON.stringify("/api/chat") },
};
await build(config);
const server = await preview({
  ...config,
  preview: { host: "127.0.0.1", port: 5187 },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  let stallRouter = false;
  let posts = 0,
    verified = false;
  await page.route("https://challenges.cloudflare.com/turnstile/**", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `window.turnstile = {
      render(host,opts) {
        window.challenge=opts;
        host.style.height="65px";
        host.textContent="Simulated challenge";
        return "id";
      },
      remove(){window.removed=(window.removed||0)+1}
    }`,
    }),
  );
  await page.route("**/api/chat", (route) => {
    posts++;
    if (stallRouter) return;
    verified = route.request().headers()["x-turnstile-token"] === "fixture";
    return route.fulfill({ json: { topics: ["tests"] } });
  });
  await page.goto(server.resolvedUrls.local[0] + "#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.locator("dialog.unknown"),
    field = chat.getByRole("textbox");
  async function ask() {
    await field.fill("How did Clark test AeroDrop?");
    await field.press("Enter");
    await expect(chat.locator(".verification")).toContainText(
      "Simulated challenge",
    );
  }
  await ask();
  await expect(chat.locator(".reply")).toContainText("176", { timeout: 6000 });
  expect(posts).toBe(0);
  await expect(chat.locator(".verification")).toBeEmpty();
  await page.evaluate(() => window.challenge.callback("late"));
  await ask();
  await chat.getByRole("button", { name: "Clear chat" }).click();
  await expect(chat.locator(".verification")).toBeEmpty();
  expect(posts).toBe(0);
  await ask();
  await page.evaluate(() => window.challenge["error-callback"]());
  await expect(chat.locator(".verification")).toBeEmpty();
  expect(posts).toBe(0);
  await chat.getByRole("button", { name: "Clear chat" }).click();
  await ask();
  await page.evaluate(() =>
    window.challenge["before-interactive-callback"]?.(),
  );
  await expect(chat.locator(".reply")).toContainText("176", { timeout: 4200 });
  await expect(chat.locator(".verification")).toBeEmpty();
  expect(posts).toBe(0);
  await page.evaluate(() => window.challenge.callback("late"));
  await chat.getByRole("button", { name: "Clear chat" }).click();
  await field.fill("How did Clark test AeroDrop?");
  await expect(chat.locator(".verification")).toContainText(
    "Simulated challenge",
  );
  await page.evaluate(() =>
    window.challenge["before-interactive-callback"]?.(),
  );
  await page.waitForTimeout(3200);
  expect(posts).toBe(0);
  await page.evaluate(() => window.challenge.callback("fixture"));
  await field.press("Enter");
  await expect(chat.locator(".reply")).toContainText("176");
  expect(posts).toBe(1);
  expect(verified).toBe(true);
  expect(await page.evaluate(() => window.removed)).toBe(5);
  await chat.getByRole("button", { name: "Clear chat" }).click();
  await field.fill("How did Clark test AeroDrop?");
  await expect(chat.locator(".verification")).toBeVisible();
  await field.fill("");
  await expect(chat.locator(".verification")).toBeEmpty();
  await page.evaluate(() => window.challenge.callback("discarded"));
  expect(posts).toBe(1);
  stallRouter = true;
  await ask();
  await page.waitForTimeout(1800);
  await page.evaluate(() => window.challenge.callback("fresh"));
  await expect(chat.locator(".reply")).toContainText("176", { timeout: 9000 });
  expect(posts).toBe(2);
  console.log(
    "Stall, late token, cancellation, interaction, draft reset, upstream timeout and retry passed",
  );
} finally {
  await browser.close();
  await server.close();
}
