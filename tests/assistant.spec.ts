import { test, expect } from "@playwright/test";
test("??? can answer offline, follow up and open evidence", async ({
  page,
}) => {
  await page.goto("/#home");
  const opener = page.getByRole("button", { name: /Ask Clark/ });
  await expect(opener).toBeVisible({ timeout: 2000 });
  await opener.click();
  const chat = page.getByRole("dialog", { name: "???", exact: true });
  await expect(chat.getByRole("button", { name: "Voice off" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  const field = chat.getByRole("textbox");
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  await expect(chat.getByRole("log")).toContainText("176");
  await expect(chat.locator(".reply strong")).toHaveText("???");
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
  const panel = page.getByRole("dialog", { name: "???", exact: true });
  await expect(panel.getByRole("button", { name: "Voice off" })).toBeVisible();
  await panel.getByRole("button", { name: "Voice off" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-audio", "playing");
  await expect(panel).not.toContainText("Kore speaking");
  await expect(page.locator("body")).not.toHaveAttribute("data-spoken", /.+/);
  await page.setViewportSize({ width: 740, height: 360 });
  await expect(panel.locator(".cosmos")).toBeVisible({ timeout: 1500 });
  await page.setViewportSize({ width: 320, height: 568 });
  const field = panel.getByRole("textbox");
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  await expect(panel.getByRole("log")).toContainText("176", { timeout: 8500 });
  await expect(page.locator("body")).toHaveAttribute("data-audio", "playing");
  await expect(panel).not.toContainText("Kore speaking");
  await expect(page.locator("body")).not.toHaveAttribute("data-spoken", /.+/);
  await panel.getByText("Clear chat").click();
  await expect(panel).not.toContainText("Kore speaking");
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
    if (i) await page.getByRole("button", { name: "Restore chat" }).click();
    else await opener.click();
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

for (const width of [1280, 390]) {
  test(
    "browsing the portfolio keeps chat and drafts at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/#home");
      await page.getByRole("button", { name: /Ask Clark/ }).click();
      const panel = page.getByRole("dialog", { name: "???", exact: true });
      const field = panel.getByRole("textbox");
      await field.fill("What is AeroDrop?");
      expect(await panel.evaluate((el) => el.matches(":modal"))).toBe(false);
      // The hero disk handles wheel events for its orbit control.
      await page.mouse.move(65, 32);
      await page.mouse.wheel(0, 500);
      await expect
        .poll(() => page.evaluate(() => scrollY))
        .toBeGreaterThan(100);
      if (width < 760) await page.locator(".menu").click();
      await page.locator('#nav a[href="#projects"]').click();
      await expect(page).toHaveURL(/#projects/);
      await expect(field).toHaveValue("What is AeroDrop?");
      await panel.getByRole("button", { name: "Minimize chat" }).click();
      await expect(field).toBeHidden();
      await panel.getByRole("button", { name: "Restore chat" }).click();
      await field.press("Enter");
      await expect(panel.getByRole("log")).toContainText("Flutter");
      await panel.getByRole("button", { name: "AeroDrop case study" }).click();
      await expect(page.locator("#aero-study")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.locator("#aero-study")).toBeHidden();
      await expect(panel).toBeVisible();
      await expect(panel.getByRole("log")).toContainText("Flutter");
    },
  );
}
