import { test, expect } from "@playwright/test";
test("UNKNOWN??? can answer offline, follow up and open evidence", async ({
  page,
}) => {
  await page.goto("/#home");
  const opener = page.getByRole("button", { name: /Ask Clark/ });
  await expect(opener).toBeVisible({ timeout: 2000 });
  await opener.click();
  const chat = page.getByRole("dialog", { name: "UNKNOWN???" });
  await expect(chat.getByRole("button", { name: "Voice off" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  const field = chat.getByRole("textbox");
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  await expect(chat.getByRole("log")).toContainText("176");
  await field.fill("What was his role there?");
  await field.press("Enter");
  await expect(chat.getByRole("log")).toContainText("Flutter");
  await chat
    .getByRole("button", { name: "AeroDrop case study" })
    .last()
    .click();
  await expect(page.locator("#aero-study")).toBeVisible();
});

test("Kore is opt-in, never swaps speakers, and stops on clear or close", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    const Base = window.Audio;
    window.Audio = class extends Base {
      constructor() {
        super();
        this.addEventListener("playing", () =>
          document.body.setAttribute("data-audio", "playing"),
        );
        this.onpause = () => document.body.setAttribute("data-audio", "paused");
      }
    };
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [],
        speak: (utterance: SpeechSynthesisUtterance) => {
          document.body.dataset.spoken = utterance.text;
        },
        cancel: () => {
          delete document.body.dataset.spoken;
        },
      },
    });
  });
  await page.goto("/#home");
  const opener = page.getByRole("button", { name: /Ask Clark/ });
  await opener.click();
  const panel = page.getByRole("dialog", { name: "UNKNOWN???" });
  await expect(panel.getByRole("button", { name: "Voice off" })).toBeVisible();
  await panel.getByRole("button", { name: "Voice off" }).click();
  await expect(panel.locator(".voice-status")).toContainText("Kore speaking");
  await expect(page.locator("body")).not.toHaveAttribute("data-spoken", /.+/);
  await page.setViewportSize({ width: 740, height: 360 });
  await expect(panel.locator(".voice-status")).toBeVisible({ timeout: 1500 });
  await page.setViewportSize({ width: 320, height: 568 });
  const field = panel.getByRole("textbox");
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  await expect(panel.getByRole("log")).toContainText("176");
  await expect(panel.locator(".voice-status")).toHaveText("Kore speaking");
  await expect(page.locator("body")).not.toHaveAttribute("data-spoken", /.+/);
  await panel.getByText("Clear chat").click();
  await expect(panel.locator(".voice-status")).toBeEmpty();
  await expect(page.locator("body")).toHaveAttribute("data-audio", "paused");
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-audio", "playing");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-audio", "paused");
  await opener.click();
  await panel.getByRole("button", { name: "Voice on" }).click();
  await expect(page.locator("body")).not.toHaveAttribute(
    "data-spoken",
    /Welcome/,
  );
  await panel.getByText("Clear chat").click();
  await panel.getByRole("button", { name: /available for OJT/ }).click();
  await expect(panel.getByRole("log")).toContainText("Cebu");
  await panel.getByText("Clear chat").click();
  await expect(panel.getByRole("log")).toBeEmpty();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});

test("assistant video action plays again without switching to photos", async ({
  page,
}) => {
  await page.goto("/#home");
  const opener = page.getByRole("button", { name: /Ask Clark/ });
  const video = page.locator("#safe video");
  for (let i = 0; i < 2; i++) {
    await opener.click();
    if (!i) {
      await page.getByRole("textbox").fill("Tell me about SafeDegrees");
      await page.keyboard.press("Enter");
    }
    await page
      .getByRole("button", { name: "Watch video", exact: true })
      .click();
    await expect(video).toBeVisible();
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused))
      .toBe(false);
  }
});
