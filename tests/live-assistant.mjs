// Opt in with a running dev server or --pages. Each verified question uses chat quota.
import { chromium, expect } from "@playwright/test";

const desktop = process.argv.includes("--desktop");
const live = process.argv.includes("--pages");
const interactive = process.argv.includes("--interactive");
const browser = await chromium.launch({
  channel: "chrome",
  headless: !interactive,
});
try {
  const page = await browser.newPage({
    viewport: desktop
      ? { width: 1366, height: 768 }
      : { width: 390, height: 844 },
    isMobile: !desktop,
    hasTouch: !desktop,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.name));
  await page.addInitScript(() => {
    const AudioBase = window.Audio;
    window.Audio = class extends AudioBase {
      constructor() {
        super();
        window.testPlayer = this;
      }
    };
  });
  let requests = 0,
    routing;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/chat") && r.method() === "POST") requests++;
  });
  page.on("response", (r) => {
    if (r.url().endsWith("/api/chat") && r.request().method() === "POST")
      routing = r;
  });
  const response = await page.goto(
    live
      ? "https://clarkrdnt.github.io/Portfolio/#home"
      : "http://127.0.0.1:5174/#home",
  );
  expect(response.status()).toBe(200);
  console.log("Testing", page.url(), desktop ? "desktop" : "mobile");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const dialog = page.getByRole("dialog", { name: "???", exact: true });
  const click = (name) =>
    dialog.getByRole("button", { name, exact: true }).click();
  await dialog.getByRole("button", { name: /available for OJT/ }).click();
  await expect(dialog.getByRole("log")).toContainText("Cebu", {
    timeout: 10000,
  });
  expect(requests).toBe(0);
  console.log("OJT answered locally without using quota");
  await click("Voice off");
  const field = dialog.getByRole("textbox");
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  const answer = dialog.locator(".reply").nth(1);
  await expect(answer.locator("strong")).toHaveText("???", { timeout: 45000 });
  const beforePlayback = requests;
  const clock = () => page.evaluate(() => window.testPlayer.currentTime);
  await expect(answer).toContainText("contributed", { timeout: 8000 });
  await click("Pause voice");
  const time = await clock(),
    text = await answer.innerText();
  expect(text).not.toContain("176");
  expect(
    await page.evaluate(() => new URL(window.testPlayer.currentSrc).pathname),
  ).toMatch(/\/kore-aerodrop-tests\.mp3$/);
  await page.waitForTimeout(850);
  expect(await clock()).toBeCloseTo(time, 1);
  expect(await answer.innerText()).toBe(text);
  await click("Resume voice");
  // The cue starts at 3.33s (intro) + 2.95s in the tests recording.
  const marker = await page.waitForFunction(
    () =>
      document
        .querySelectorAll(".unknown .reply")[1]
        ?.textContent?.includes("176") && window.testPlayer.currentTime,
    null,
    { timeout: 8500 },
  );
  const at = await marker.jsonValue();
  expect(at).toBeGreaterThanOrEqual(6.18);
  expect(at).toBeLessThan(7.05);
  expect(await answer.innerText()).not.toContain("acceptance testing");
  console.log("Kore cue observed at", at.toFixed(2), "seconds");
  await click("Voice on");
  await expect(answer).toContainText("acceptance testing");
  await expect(dialog).not.toContainText("Kore speaking");
  expect(await page.evaluate(() => window.testPlayer.paused)).toBe(true);
  await click("Clear chat");
  await click("Voice off");
  await expect.poll(clock).toBeGreaterThan(0);
  await click("Voice on");
  expect(requests).toBe(beforePlayback);
  expect(errors).toEqual([]);
  console.log("Kore pause, text sync, resume, mute and reset passed");
  if (!routing)
    throw new Error(
      requests
        ? "Chat POST did not complete"
        : "Local answer only. Turnstile did not authorize a chat POST.",
    );
  expect(requests).toBe(1);
  expect(routing.status()).toBe(200);
  const result = await routing.json();
  expect(
    result.topics,
    "Gemini topic selection, provider status " +
      (result.status ?? "unspecified"),
  ).toContain("tests");
  console.log("Verified Gemini selected the AeroDrop testing evidence.");
} finally {
  await browser.close();
}
