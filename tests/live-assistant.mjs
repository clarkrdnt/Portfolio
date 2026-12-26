// Opt in with a running dev server or --pages. This consumes Gemini and TTS quota.
import { chromium, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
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
  let requests = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/chat")) requests++;
  });
  const live = process.argv.includes("--pages");
  const response = await page.goto(
    live
      ? "https://clarkrdnt.github.io/Portfolio/#home"
      : "http://127.0.0.1:5174/#home",
  );
  expect(response.status()).toBe(200);
  console.log("Testing", page.url());
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const dialog = page.getByRole("dialog", { name: "UNKNOWN???" });
  await dialog.getByRole("button", { name: /available for OJT/ }).click();
  await expect(dialog.getByRole("log")).toContainText("Cebu", {
    timeout: 10000,
  });
  expect(requests).toBe(0);
  console.log("OJT answered locally without using quota");
  const field = dialog.getByRole("textbox");
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  const answer = dialog.locator(".reply").last();
  await expect(answer).toContainText("UNKNOWN??? · Gemini", { timeout: 47000 });
  await expect(answer).toContainText("176");
  console.log("Gemini selected the AeroDrop testing evidence");
  const beforePlayback = requests;
  await dialog.getByRole("button", { name: "Voice off" }).click();
  await expect(dialog.locator(".voice-status")).toHaveText("Kore speaking");
  await expect
    .poll(() => page.evaluate(() => window.testPlayer.currentTime))
    .toBeGreaterThan(0.4);
  expect(requests).toBe(beforePlayback);
  console.log("Recorded Kore playback passed without a TTS call");
  await dialog.getByRole("button", { name: "Voice on" }).click();
  await dialog.getByRole("button", { name: "Clear chat" }).click();
  const audioResponse = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/api/chat"),
    { timeout: 53000 },
  );
  await dialog.getByRole("button", { name: "Voice off" }).click();
  const { audio, status } = await (await audioResponse).json();
  if (!audio)
    throw new Error(
      "Kore returned no audio, status " + (status ?? "unavailable"),
    );
  const wav = Buffer.from(audio, "base64");
  expect(wav.toString("ascii", 0, 4)).toBe("RIFF");
  await expect
    .poll(() => page.evaluate(() => window.testPlayer.currentTime))
    .toBeGreaterThan(0.4);
  await expect(dialog.locator(".voice-status")).toHaveText("Kore speaking");
  console.log(
    "Kore playing, duration",
    await page.evaluate(() => window.testPlayer.duration),
  );
  if (process.env.SAVE_KORE_SAMPLE === "1")
    await writeFile(".preview/kore-welcome.wav", wav);
  await dialog.getByRole("button", { name: "Voice on" }).click();
  expect(await page.evaluate(() => window.testPlayer.paused)).toBe(true);
  expect(errors).toEqual([]);
  console.log("Stop control passed");
} finally {
  await browser.close();
}
