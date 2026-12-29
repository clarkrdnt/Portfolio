import { test, expect } from "@playwright/test";

test("both hero actions fit on the first screen of small phones", async ({
  page,
}) => {
  await page.goto("/#home");
  const hero = page.getByRole("region", { name: "Introduction" });
  await expect(hero.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    "I build software, prototype hardware, and test both.",
  );
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [375, 667],
    [390, 844],
    [568, 320],
    [667, 375],
    [812, 375],
    [844, 390],
    [932, 430],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    for (const name of ["View projects", "Contact me"]) {
      await expect(
        hero.getByRole("link", { name }),
        width + "px",
      ).toBeInViewport({ ratio: 1, timeout: 1500 });
    }
  }
});

test("viewing angle works by keyboard, drag and reset with the animation paused", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const angle = page.getByRole("slider", { name: "Viewing angle" });
  await expect(angle).toHaveValue("6", { timeout: 2400 });
  const shot = () =>
    page.screenshot({ clip: { x: 850, y: 260, width: 270, height: 280 } });
  const original = await shot();
  await angle.press("ArrowRight");
  await expect(angle).toHaveValue("7");
  await angle.press("End");
  await expect(angle).toHaveValue("360", { timeout: 1000 });
  await expect.poll(async () => (await shot()).equals(original)).toBe(false);
  const end = await shot();
  await angle.press("Home");
  await expect(angle).toHaveValue("0");
  await expect.poll(async () => (await shot()).equals(end)).toBe(true);
  // Dragging left from zero crosses the boundary into the other half of the orbit.
  await page.mouse.move(980, 390);
  await page.mouse.down();
  await page.mouse.move(820, 390, { steps: 8 });
  await page.mouse.up();
  const current = Number(await angle.inputValue());
  expect(current).toBeLessThan(Number(await angle.getAttribute("max")));
  expect(current).toBeGreaterThan(180);
  await page.getByRole("button", { name: "Reset viewing angle" }).click();
  await expect(angle).toHaveValue("6");
  await expect.poll(async () => (await shot()).equals(original)).toBe(true);
});
test("no black hole controls appear without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  await expect(page.getByRole("slider", { name: "Viewing angle" })).toHaveCount(
    0,
  );
});
test("readers can jump to any project by its name", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#projects");
  const index = page.getByRole("navigation", { name: "Project index" });
  await index
    .getByRole("link", { name: "SafeDegrees" })
    .click({ timeout: 2200 });
  await expect(page).toHaveURL(/#safe$/);
  await expect(
    page.getByRole("heading", { name: "SafeDegrees", exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByRole("group", { name: "SafeDegrees gallery" }),
  ).toBeInViewport();
});
test("black hole controls stay clear of the introduction on phones", async ({
  page,
}) => {
  await page.goto("/");
  for (const [width, height] of [
    [667, 375],
    [390, 844],
    [568, 320],
    [320, 640],
    [760, 460],
    [480, 420],
  ]) {
    await page.setViewportSize({ width, height });
    const slider = page.getByRole("button", { name: "Scene controls" });
    await expect(slider).toBeVisible();
    const box = (await slider.boundingBox())!;
    const intro = page.locator("#home").getByRole("heading");
    const boundary = width > height ? page.locator(".intro p").first() : intro;
    expect(box.y + box.height, width + "px").toBeLessThan(
      (await boundary.boundingBox())!.y,
    );
  }
});
test("mouse wheel orbits over the disk and scrolls normally elsewhere", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const slider = page.getByRole("slider", { name: "Viewing angle" });
  await slider.press("End");
  await page.mouse.move(983, 395);
  await page.mouse.wheel(0, 100);
  await expect(slider).not.toHaveValue("360", { timeout: 1600 });
  expect(Number(await slider.inputValue())).toBeLessThan(20);
  expect(await page.evaluate(() => window.scrollY)).toEqual(0);
  await slider.hover();
  await page.mouse.wheel(0, -200);
  await expect
    .poll(async () => Number(await slider.inputValue()))
    .toBeGreaterThan(330);
  await page.mouse.move(246, 378);
  await page.mouse.wheel(0, 300);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(0);
});
test("opening plays once, can be skipped, and stays off for reduced motion and section links", async ({
  page,
}) => {
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Skip intro" });
  await expect(skip).toBeHidden();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#projects");
  await expect(skip).toBeHidden();
  await page.goto("/?intro-test");
  await expect(skip).toBeVisible({ timeout: 1400 });
  await skip.click();
  await expect(skip).toBeHidden();
  await page.reload();
  await expect(skip).toBeHidden();
});
test("replay runs on demand without reloading or changing motion settings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  await page.getByRole("button", { name: "Close chat" }).click();
  const replay = page.getByRole("button", { name: "Replay intro" });
  await page.locator("#scene-toggle").click();
  await replay.click({ timeout: 2300 });
  const skip = page.getByRole("button", { name: "Skip intro" });
  await expect(skip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#scene-toggle")).toBeFocused();
  await page.locator("#scene-toggle").click();
  await replay.click();
  await expect(skip).toBeVisible();
  await expect(skip).toBeHidden({ timeout: 11000 });
  await expect(page.locator("#scene-toggle")).toBeFocused();
  await expect(page.getByRole("button", { name: "Motion off" })).toBeVisible();
  await expect(page).toHaveURL(/#home$/);
});
test("intro audio stays in sync when muted and stops on skip", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/#home");
  const replay = page.getByRole("button", { name: "Replay intro" });
  await page.locator("#scene-toggle").click();
  await replay.click();
  const sound = page.getByRole("button", { name: "Sound on" });
  await expect(sound).toBeVisible({ timeout: 2200 });
  const track = page.locator(".merger audio");
  const ref = await track.elementHandle();
  await expect
    .poll(() => track.evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThan(0);
  await sound.click();
  await expect(track).toHaveJSProperty("muted", true);
  await page.getByRole("button", { name: "Skip intro" }).click();
  expect(await ref!.evaluate((a) => (a as HTMLAudioElement).paused)).toBe(true);
  await page.locator("#scene-toggle").click();
  await replay.click();
  await page.getByRole("button", { name: "Sound off" }).click();
  await expect(sound).toBeVisible();
  await expect(track).toHaveJSProperty("muted", false);
  await page.keyboard.press("Escape");
  await expect(page.locator("#scene-toggle")).toBeFocused();
});

test("the opening keeps navigation available and covered content inactive", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?intro=1");
  const skip = page.getByRole("button", { name: "Skip intro" });
  const header = page.getByRole("banner");
  await expect(skip).toBeVisible();
  await expect(header).toBeVisible({ timeout: 1000 });
  await skip.focus();
  await expect(page.locator("main")).toHaveJSProperty("inert", true);
  await page
    .locator('main a[href="#projects"]')
    .first()
    .evaluate((el) => (el as HTMLElement).focus());
  await expect(skip).toBeFocused();
  await header
    .getByRole("button", { name: "Choose theme" })
    .click({ timeout: 1500 });
  await page.keyboard.press("Escape");
  await expect(skip).toBeVisible();
  await header.getByRole("link", { name: "Projects", exact: true }).click();
  await expect(skip).toBeHidden({ timeout: 1000 });
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page).toHaveURL(/#projects$/);
});
