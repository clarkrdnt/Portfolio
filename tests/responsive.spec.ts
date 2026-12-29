import { test, expect } from "@playwright/test";

test("short landscape keeps navigation and chat choices in reach", async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto("/#home");
  const menu = page.getByRole("button", { name: "Toggle navigation" });
  const reset = page.getByRole("button", { name: "Reset viewing angle" });
  await page.getByRole("button", { name: "Scene controls" }).click();
  await expect(reset).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(page.locator(".dock .motion")).toBeInViewport({ ratio: 1 });
  await menu.click();
  const nav = page.locator("#nav");
  expect
    .soft(await nav.evaluate((n) => n.scrollHeight - n.clientHeight))
    .toBe(0);
  await expect.soft(nav.getByText("Contact")).toBeInViewport({ ratio: 1 });
  await menu.click();
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.getByRole("dialog", { name: "???" });
  const thread = chat.locator(".thread");
  await expect(thread).toBeVisible();
  expect
    .soft(await thread.evaluate((n) => n.clientHeight))
    .toBeGreaterThanOrEqual(150);
  expect
    .soft(await thread.evaluate((n) => n.scrollHeight - n.clientHeight))
    .toBe(0);
  await expect(chat.locator(".cosmos")).toBeInViewport({ ratio: 1 });
  const field = chat.getByRole("textbox");
  await expect(field).toBeInViewport({ ratio: 1 });
  await chat.getByRole("button", { name: "Voice off" }).click();
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  await expect(
    chat.getByRole("button", { name: "Show full answer" }),
  ).toBeVisible({ timeout: 8500 });
  await expect(chat.getByRole("button", { name: "Close chat" })).toBeInViewport(
    { ratio: 1 },
  );
  expect(await chat.evaluate((n) => n.scrollWidth - n.clientWidth)).toBe(0);
});

test("expanding chat in narrow landscape gives the conversation more room", async ({
  page,
}) => {
  await page.setViewportSize({ width: 480, height: 320 });
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.getByRole("dialog", { name: "???" });
  const thread = chat.locator(".thread");
  const field = chat.getByRole("textbox");
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  await expect(chat.getByRole("log")).toContainText("176");
  const before = await thread.evaluate((n) => n.clientHeight);
  await chat.getByRole("button", { name: "Expand chat" }).click();
  await expect
    .poll(() => thread.evaluate((n) => n.clientHeight))
    .toBeGreaterThan(before);
  const disk = (await chat.locator(".cosmos").boundingBox())!;
  expect(disk.y + disk.height).toBeLessThanOrEqual(
    (await thread.boundingBox())!.y,
  );
  await expect(field).toBeInViewport({ ratio: 1 });
});

test("tablet hero keeps replay and motion controls on one line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/#home");
  await page.evaluate(() => document.fonts.ready);
  for (const button of await page.locator(".dock .playback button").all()) {
    const lines = await button.evaluate((el) => {
      const range = document.createRange();
      // Count just the label's lines. The icon and span also have rectangles.
      range.selectNodeContents(
        el.querySelector("span")?.firstChild ?? el.lastChild!,
      );
      return range.getClientRects().length;
    });
    expect.soft(lines).toBe(1);
  }
  const replay = (await page.locator(".dock .replay").boundingBox())!;
  const cue = await page.locator(".dock .scroll").boundingBox();
  if (cue) expect(replay.x - cue.x - cue.width).toBeGreaterThanOrEqual(8);
});

test("small phones have separated hero actions and tappable timeline links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/#home");
  await page.evaluate(() => document.fonts.ready);
  const copy = (await page.locator(".copy-hero").boundingBox())!;
  const motion = (await page.locator(".motion").boundingBox())!;
  expect.soft(motion.x - copy.x - copy.width).toBeGreaterThanOrEqual(8);
  const links = page.locator(".timeline a");
  await expect(links).toHaveCount(3);
  for (const link of await links.all())
    expect.soft((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test("gallery edges indicate more thumbnails until the row fits", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/#projects");
  const strip = page.locator("#safe .thumbs");
  await expect
    .soft(strip)
    .not.toHaveCSS("mask-image", "none", { timeout: 1000 });
  const initial = await strip.evaluate((n) => getComputedStyle(n).maskImage);
  await strip.getByRole("button", { name: /Reading history/ }).click();
  expect(await strip.evaluate((n) => n.scrollLeft)).toBeGreaterThan(0);
  await expect(strip).not.toHaveCSS("mask-image", initial);
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(strip).toHaveCSS("mask-image", "none");
});
