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
        host.style.height=opts.size==="compact"?"140px":"65px";
        host.style.width=opts.size==="compact"?"150px":"300px";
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
  const clear = () => chat.getByRole("button", { name: "Clear chat" }).click();
  const local = chat.getByRole("button", { name: "Use saved answer" });

  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await ask();
    await page.evaluate(() =>
      window.challenge["before-interactive-callback"](),
    );
    expect(await page.evaluate(() => window.challenge.size)).toBe(
      width === 320 ? "compact" : "normal",
    );
    await expect(local).toBeInViewport({ ratio: 1 });
    await expect(chat.getByText("Simulated challenge")).toBeInViewport({
      ratio: 1,
    });
    await local.tap();
    await expect(chat.locator(".reply")).toContainText("176");
    await expect(chat.locator(".verification")).toBeEmpty();
    await page.evaluate(() => window.challenge.callback("late"));
    expect(posts).toBe(0);
    await clear();
  }
  // The interactive wait and routing deadline must both outlast the automatic check.
  await ask();
  await page.evaluate(() => window.challenge["before-interactive-callback"]());
  await page.waitForTimeout(10000);
  await expect(local).toBeVisible();
  await expect(chat.locator(".reply")).toHaveCount(0);
  await page.evaluate(() => window.challenge.callback("fixture"));
  await expect(chat.locator(".reply")).toContainText("176");
  expect(verified).toBe(true);
  expect(posts).toBe(1);
  await clear();
  await field.fill("How did Clark test AeroDrop?");
  await expect(chat.locator(".verification")).toContainText(
    "Simulated challenge",
  );
  await page.evaluate(() => window.challenge["before-interactive-callback"]());
  await expect(local).toBeHidden();
  await field.press("Enter");
  await expect(local).toBeVisible();
  await page.evaluate(() => window.challenge.callback("fixture"));
  await expect(chat.locator(".reply")).toContainText("176");
  expect(posts).toBe(2);
  await clear();
  // A failed pre-check gets one fresh widget on submission.
  await field.fill("How did Clark test AeroDrop?");
  await expect(chat.locator(".verification")).toContainText(
    "Simulated challenge",
  );
  await page.evaluate(() => window.challenge["error-callback"]("fixture"));
  await expect(chat.locator(".verification")).toBeEmpty();
  await field.press("Enter");
  await expect(chat.locator(".verification")).toContainText(
    "Simulated challenge",
  );
  await page.evaluate(() => window.challenge.callback("fixture"));
  await expect(chat.locator(".reply")).toContainText("176");
  expect(posts).toBe(3);
  await clear();
  await field.fill("How did Clark test AeroDrop?");
  await expect(chat.locator(".verification")).toContainText(
    "Simulated challenge",
  );
  await field.fill("");
  await expect(chat.locator(".verification")).toBeEmpty();
  await page.evaluate(() => window.challenge.callback("discarded"));
  expect(posts).toBe(3);
  stallRouter = true;
  await ask();
  await page.waitForTimeout(1800);
  await page.evaluate(() => window.challenge.callback("fresh"));
  await expect(chat.locator(".reply")).toContainText("176", { timeout: 9000 });
  expect(posts).toBe(4);
  await clear();
  await page.clock.install();
  await ask();
  await page.evaluate(() => window.challenge["before-interactive-callback"]());
  await expect(local).toBeVisible();
  await page.clock.fastForward(20100);
  await expect(chat.locator(".verification")).toBeEmpty();
  await expect(chat.locator(".reply")).toContainText("176");
  expect(posts).toBe(4);
  console.log(
    "Stall, late token, cancellation, interaction, draft reset, upstream timeout and retry passed",
  );
} finally {
  await browser.close();
  await server.close();
}
