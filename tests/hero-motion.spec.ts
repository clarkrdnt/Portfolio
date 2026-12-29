import { test, expect } from "@playwright/test";
test.use({
  reducedMotion: "no-preference",
  viewport: { width: 1440, height: 900 },
});
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    // Exercise both disks even on low-power CI runners.
    Object.defineProperties(navigator, {
      hardwareConcurrency: { value: 8 },
      deviceMemory: { value: 8 },
    });
    const gl = WebGL2RenderingContext.prototype,
      upload = gl.uniform4fv,
      wave = gl.uniform3fv,
      uniform = gl.getUniformLocation;
    const names = new Map<WebGLUniformLocation, string>();
    const state = {
      charge: 0,
      wave: 1,
      heroVoice: 0,
      chatVoice: 0,
      star: 0,
      frames: 0,
    };
    Object.assign(window, { state });
    gl.getUniformLocation = function (p, name) {
      const loc = uniform.call(this, p, name);
      if (loc) names.set(loc, name);
      return loc;
    };
    gl.uniform4fv = function (location, v) {
      const hero = (this.canvas as HTMLCanvasElement).matches(".accretion");
      if (location && names.get(location) === "mood") {
        if (hero) {
          state.heroVoice = v[3];
          state.frames++;
        } else state.chatVoice = v[3];
      }
      if (hero && location && names.get(location) === "encounter") {
        state.charge = v[3];
        state.star = Math.max(state.star, v[2]);
      }
      upload.call(this, location, v);
    };
    gl.uniform3fv = function (location, v) {
      if (
        location &&
        names.get(location) === "transient" &&
        (this.canvas as HTMLCanvasElement).matches(".accretion")
      )
        state.wave = v[0];
      wave.call(this, location, v);
    };
  });
});
test("the hero responds to a hold, release and the same voice envelope as chat", async ({
  page,
}) => {
  // The disk caps simulation steps at 65ms even on a software renderer.
  test.setTimeout(60000);
  const read = () => page.evaluate(() => (window as any).state);
  await page.goto("/#home");
  await page.locator(".accretion.ready").waitFor();
  await page.mouse.move(1100, 450);
  await page.mouse.down();
  await expect.poll(async () => (await read()).charge).toBeGreaterThan(0.5);
  await page.mouse.up();
  await expect.poll(async () => (await read()).wave).toBeLessThan(0.9);
  await expect
    .poll(async () => (await read()).wave, {
      timeout: 10000,
      intervals: [100, 200],
    })
    .toBe(1);
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const d = page.locator("dialog.unknown");
  await d.getByRole("button", { name: "Voice off" }).click();
  await d.getByRole("button", { name: /available for OJT/ }).click();
  await expect
    .poll(async () => {
      const s = await read();
      return s.heroVoice > 0.07 && s.chatVoice > 0.1;
    })
    .toBe(true);
  await d.getByRole("button", { name: "Pause voice" }).click();
  await expect.poll(async () => (await read()).heroVoice).toBeLessThan(0.01);
  await d.getByRole("button", { name: "Close chat" }).click();
  await expect
    .poll(async () => (await read()).star, { timeout: 30000 })
    .toBeGreaterThan(0.4);
});

test.describe("touch", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  test("cancel clears a hold, swipe resets, and chat rests the mobile hero", async ({
    page,
  }) => {
    await page.goto("/#home");
    await page.locator(".accretion.ready").waitFor();
    const read = () => page.evaluate(() => (window as any).state);
    const c = await page.context().newCDPSession(page);
    const touch = (type: string, x?: number) =>
      c.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x ? [{ x, y: 210 }] : [],
      });
    await touch("touchStart", 195);
    await expect.poll(async () => (await read()).charge).toBeGreaterThan(0.4);
    await touch("touchCancel");
    await expect.poll(async () => (await read()).charge).toBeLessThan(0.1);
    expect((await read()).wave).toBe(1);
    await touch("touchStart", 110);
    for (let x = 126; x <= 270; x += 16) await touch("touchMove", x);
    await touch("touchEnd");
    await page.getByRole("button", { name: "Scene controls" }).tap();
    const angle = page.getByRole("slider", { name: "Viewing angle" });
    await expect(angle).not.toHaveValue("6");
    await page.getByRole("button", { name: "Reset viewing angle" }).tap();
    await expect(angle).toHaveValue("6");
    await page.getByRole("button", { name: /Ask Clark/ }).tap();
    const close = page.getByRole("button", { name: "Close chat" });
    await expect(close).toBeVisible();
    await page.waitForTimeout(350);
    const { frames } = await read();
    await page.waitForTimeout(350);
    expect((await read()).frames).toBe(frames);
    await close.tap();
    await expect
      .poll(async () => (await read()).frames)
      .toBeGreaterThan(frames);
  });
});
