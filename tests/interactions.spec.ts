import { test, expect } from "@playwright/test";

test("case study title and close control stay above the scrolling text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#projects");
  for (const name of ["AeroDrop", "SafeDegrees", "SynithAI"]) {
    const trigger = page
      .getByRole("article", { name })
      .getByRole("button", { name: "Read case study" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name });
    const title = dialog.getByRole("heading", { level: 2 });
    const close = dialog.getByRole("button", { name: "Close case study" });
    const initial = await title.boundingBox();
    await dialog.hover();
    await page.mouse.wheel(0, 470);
    await expect(
      dialog.getByRole("heading", { level: 3 }).first(),
    ).not.toBeInViewport({ timeout: 1700 });
    await expect(title).toBeInViewport();
    expect((await title.boundingBox())!.y).toBeCloseTo(initial!.y);
    await close.click();
    await expect(trigger).toBeFocused();
  }
});
test("landscape gives the introduction room beside the disk", async ({
  page,
}) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({
    ratio: 1,
    timeout: 1500,
  });
  await expect(
    page.getByText("Open for OJT Software development & QA"),
  ).toBeInViewport();
});
test("gallery zoom works and returns focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#safe");
  const gallery = page.getByRole("group", { name: "SafeDegrees gallery" });
  const open = gallery.getByRole("button", { name: "Expand image" });
  await open.click({ timeout: 5000 });
  const dialog = page.getByRole("dialog", { name: "Image viewer" });
  const image = dialog.getByRole("img");
  await expect(image).toBeVisible();
  const before = await image.boundingBox();
  await dialog.getByRole("button", { name: "Zoom in" }).click();
  await expect
    .poll(async () => (await image.boundingBox())!.width)
    .toBeGreaterThan(before!.width);
  await dialog.getByRole("button", { name: "Zoom out" }).click();
  await expect(
    dialog.getByRole("button", { name: "Reset zoom" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(dialog.getByText("SafeDegrees concept artwork")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await expect(gallery.getByText("Image 2 of 8")).toBeVisible();
});
test("touch drag on the photo changes slides without accidentally zooming", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#safe");
  const gallery = page.getByRole("group", { name: "SafeDegrees gallery" });
  const session = await context.newCDPSession(page);
  await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  const img = gallery.getByRole("img", {
    name: "SafeDegrees prototype beside a laptop showing the dashboard",
  });
  // Exercise swiping independently of the amount of copy above the gallery.
  await img.scrollIntoViewIfNeeded();
  const box = (await img.boundingBox())!;
  const touch = (progress: number) => [
    {
      x: box.x + box.width * (0.72 - progress * 0.45),
      y: box.y + box.height / 2,
    },
  ];
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: touch(0),
  });
  for (let i = 1; i <= 5; i++)
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: touch(i / 5),
    });
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(gallery.getByText("Image 2 of 8")).toBeVisible({
    timeout: 1500,
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("contact stars orbit only with motion enabled", async ({ page }) => {
  await page.goto("/#contact");
  const frame = () =>
    page.locator(".galaxy canvas").evaluate((el: HTMLCanvasElement) =>
      el
        .getContext("2d")!
        .getImageData(820, 310, 180, 155)
        .data.reduce((sum, n) => sum + n, 0),
    );
  const button = page.getByRole("button", { name: "Motion off" });
  await expect.poll(frame).toBeGreaterThan(0);
  const still = await frame();
  await page.waitForTimeout(200);
  expect(await frame()).toBe(still);
  await button.click();
  await page.locator("#contact").scrollIntoViewIfNeeded();
  const start = await frame();
  await expect.poll(frame, { timeout: 2400 }).not.toBe(start);
  await page.getByRole("button", { name: "Motion on" }).click();
  await page.locator("#contact").scrollIntoViewIfNeeded();
  const paused = await frame();
  await page.waitForTimeout(190);
  expect(await frame()).toBe(paused);
});
test("background layers drift independently and freeze with Motion off", async ({
  page,
}) => {
  await page.goto("/#skills");
  const layers = page.locator(".deep-space > .nebula, .deep-space > .stardust");
  await expect(layers).toHaveCount(2, { timeout: 1600 });
  const positions = () =>
    layers.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).transform),
    );
  const reduced = await positions();
  await page.waitForTimeout(180);
  expect(await positions()).toEqual(reduced);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // A transient "none" on both layers is a style change, not a moving frame.
  const nextFrame = async (previous: string[]) => {
    let frame: string[] = [];
    await expect
      .poll(async () => {
        frame = await positions();
        return (
          frame.length === 2 &&
          frame[0] !== frame[1] &&
          frame.every((value, i) => value !== "none" && value !== previous[i])
        );
      })
      .toBe(true);
    return frame;
  };
  const moving = await nextFrame(reduced);
  await nextFrame(moving);
  await page.getByRole("button", { name: "Motion on" }).click();
  await page.waitForTimeout(80);
  const stopped = await positions();
  await page.waitForTimeout(220);
  expect(await positions()).toEqual(stopped);
  await page.getByRole("button", { name: "Motion off" }).click();
  await nextFrame(stopped);
});

test("shooting stars and celestial scenery follow the motion preference", async ({
  page,
}) => {
  await page.goto("/");
  const scene = page.locator(".space .celestial");
  await expect(scene).toHaveAttribute("aria-hidden", "true", { timeout: 1600 });
  const moving = () =>
    scene.evaluate(
      (el) =>
        el
          .getAnimations({ subtree: true })
          .filter((animation) => animation.playState === "running").length,
    );
  expect(await moving()).toBe(0);
  await page.getByRole("button", { name: "Motion off" }).click();
  await expect.poll(moving).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Motion on" }).click();
  await expect.poll(moving).toBe(0);
});
