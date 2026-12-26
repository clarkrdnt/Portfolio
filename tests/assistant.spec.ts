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

test("voice is opt-in, and clearing or closing stops the conversation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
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
  await expect(page.locator("body")).toHaveAttribute("data-spoken", /Welcome/);
  await panel.getByRole("button", { name: "Voice on" }).click();
  await expect(page.locator("body")).not.toHaveAttribute(
    "data-spoken",
    /Welcome/,
  );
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
