import { readFileSync } from "node:fs";
import { answers } from "../src/answers";
import { recordingPath, type SpokenTopic } from "../src/kore";
import { cues, phrases } from "../src/speech-cues";
import { test, expect } from "@playwright/test";

test("a voice answer waits for playback, progresses on the recording clock and finishes on mute", async ({
  page,
}) => {
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/kore-aerodrop-tests.mp3*", async (route) => {
    await waiting;
    await route.continue();
  });
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.getByRole("dialog", { name: "???", exact: true });
  const field = chat.getByRole("textbox");
  await chat.getByRole("button", { name: "Voice off" }).click();
  const media = page.waitForRequest("**/kore-aerodrop-tests.mp3*");
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  await media;
  const reply = chat.locator(".reply");
  try {
    await expect(reply).toHaveCount(0, { timeout: 700 });
    await expect(chat).not.toContainText("Kore speaking");
  } finally {
    release();
  }
  await expect(reply).toContainText("contributed");
  await expect(reply).not.toContainText("acceptance testing");
  await expect(reply).toContainText("176", { timeout: 5000 });
  await chat.getByRole("button", { name: "Voice on" }).click();
  await expect(reply).toContainText("acceptance testing");
  await expect(
    chat.getByRole("button", { name: "AeroDrop case study" }),
  ).toBeVisible();
});

test("playback failure silently completes the entire reply", async ({
  page,
}) => {
  await page.route("**/*.mp3*", (r) => r.abort());
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.getByRole("dialog", { name: "???", exact: true });
  await chat.getByRole("button", { name: "Voice off" }).click();
  await chat.getByRole("button", { name: /available for OJT/ }).click();
  await expect(chat.getByRole("log")).toContainText("required hours");
  await expect(chat).not.toContainText("Kore speaking");
  await expect(chat.getByRole("textbox")).toBeEnabled();
});

test("each approved recording has ordered cues and a matching loudness track", () => {
  const levels = JSON.parse(readFileSync("src/kore-levels.txt", "utf8"));
  const topics = Object.keys(answers).filter(
    (id) => id !== "contact",
  ) as SpokenTopic[];
  expect(Object.keys(cues).sort()).toEqual([...topics].sort());
  for (const id of ["welcome", ...topics] as const) {
    const mp3 = readFileSync("public/" + recordingPath(id));
    expect(mp3.length).toBeGreaterThan(1000);
    const samples = Buffer.from(levels[id], "base64");
    expect(samples.some((level) => level > 0)).toBe(true);
    if (id === "welcome") continue;
    const parts = phrases(id);
    expect(parts.length, id).toBe(cues[id].length + 2);
    let previous = -1;
    for (const part of parts) {
      expect(part.text.trim(), id).not.toBe("");
      expect(part.start, id).toBeGreaterThan(previous);
      expect(part.start, id).toBeLessThan(samples.length / 40);
      previous = part.start;
    }
  }
});

test("a native audio interruption completes the text without a speaking indicator", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const Base = window.Audio;
    window.Audio = class extends Base {
      constructor() {
        super();
        Object.assign(window, { korePlayer: this });
      }
    };
  });
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.getByRole("dialog", { name: "???", exact: true });
  await chat.getByRole("button", { name: "Voice off" }).click();
  await chat.getByRole("button", { name: /available for OJT/ }).click();
  await expect(chat.locator(".reply")).toContainText("open to");
  await expect(chat.locator(".reply")).not.toContainText("required hours");
  await page.evaluate(() =>
    (window as Window & { korePlayer: HTMLAudioElement }).korePlayer.pause(),
  );
  await expect(chat).not.toContainText("Kore speaking");
  await expect(chat.getByRole("log")).toContainText("required hours");
  await expect(chat.getByRole("link", { name: "Contact Clark" })).toBeVisible();
});

test("clearing a reply before audio starts prevents late text and speech", async ({
  page,
}) => {
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/kore/ojt.mp3*", async (route) => {
    await blocked;
    await route.continue();
  });
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.getByRole("dialog", { name: "???", exact: true });
  await chat.getByRole("button", { name: "Voice off" }).click();
  const request = page.waitForRequest("**/kore/ojt.mp3*");
  await chat.getByRole("button", { name: /available for OJT/ }).click();
  await request;
  await chat.getByRole("button", { name: "Clear chat" }).click();
  release();
  await chat.getByRole("button", { name: /get his r/ }).click();
  await expect(chat.locator(".reply")).toContainText("covers", {
    timeout: 8000,
  });
  await expect(chat.locator(".reply")).toHaveCount(1);
  await expect(chat.getByRole("log")).not.toContainText("open to");
  await chat.getByRole("button", { name: "Voice on" }).click();
  await expect(chat.getByRole("log")).toContainText("training");
});
