import { test, expect } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true });

for (const theme of ["dark", "light"])
  test(
    "mobile assistant tracks the saved Kore waveform and rests when closed in " +
      theme,
    async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.addInitScript(
        (value) => localStorage.setItem("portfolio-theme", value),
        theme,
      );
      // Observe shader inputs while the actual player decodes and plays the approved MP3.
      await page.addInitScript(() => {
        const proto = WebGL2RenderingContext.prototype;
        const upload = proto.uniform4fv;
        const draw = proto.drawArrays;
        const watch = { frames: 0, hero: 0, peak: 0, energy: 0, typing: 0 };
        Object.assign(window, { watch });
        proto.uniform4fv = function (location, values) {
          if ((this.canvas as HTMLCanvasElement).closest(".unknown")) {
            watch.energy = values[3];
            watch.peak = Math.max(watch.peak, watch.energy);
            watch.typing = values[0];
          }
          upload.call(this, location, values);
        };
        proto.drawArrays = function (mode, first, count) {
          const canvas = this.canvas as HTMLCanvasElement;
          if (canvas.closest(".unknown")) watch.frames++;
          if (canvas.matches(".accretion")) watch.hero++;
          draw.call(this, mode, first, count);
        };
      });
      const watch = () => page.evaluate(() => (window as any).watch);
      await page.goto("/#home");
      await page.locator(".accretion.ready").waitFor();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.getByRole("button", { name: /Ask Clark/ }).click();
      const d = page.getByRole("dialog", { name: "???", exact: true });
      const field = d.getByRole("textbox");
      await field.fill("How did Clark test AeroDrop?");
      await expect
        .poll(async () => (await watch()).typing)
        .toBeGreaterThan(0.7);
      const hero = (await watch()).hero;
      await field.press("Enter");
      await expect(d.getByRole("log")).toContainText("176");
      expect((await watch()).peak).toBe(0);
      await d.getByRole("button", { name: "Voice off" }).click();
      await expect(d).not.toContainText("Kore speaking");
      await expect.poll(async () => (await watch()).peak).toBeGreaterThan(0.25);
      await d.getByRole("button", { name: "Voice on" }).click();
      await expect.poll(async () => (await watch()).energy).toBeLessThan(0.01);
      expect((await watch()).hero).toBe(hero);
      await page.keyboard.press("Escape");
      await expect(d).toBeHidden();
      const frames = (await watch()).frames;
      await expect.poll(async () => (await watch()).hero).toBeGreaterThan(hero);
      expect((await watch()).frames).toBe(frames);
    },
  );

test("reduced motion keeps the disk still during Kore playback", async ({
  page,
}) => {
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const d = page.getByRole("dialog", { name: "???", exact: true });
  const field = d.getByRole("textbox");
  await field.fill("How did Clark test AeroDrop?");
  await field.press("Enter");
  await expect(d.getByRole("log")).toContainText("176");
  await expect(d.locator(".still")).toBeHidden();
  const bounds = await d.locator(".cosmos").boundingBox();
  const frame = () =>
    page.screenshot({ clip: { ...bounds!, height: bounds!.height - 25 } });
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  const before = await frame();
  await d.getByRole("button", { name: "Voice off" }).click();
  await expect(d).not.toContainText("Kore speaking");
  await page.waitForTimeout(350);
  expect((await frame()).equals(before)).toBe(true);
});

test("short landscape keeps the scene and choices visible without WebGL", async ({
  page,
}) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind === "webgl2" && this.closest(".unknown")) return null;
      return context.call(this, kind, ...args);
    } as typeof context;
  });
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const d = page.getByRole("dialog", { name: "???", exact: true });
  await expect(d.locator(".still")).toBeVisible();
  await expect(
    d.getByRole("button", { name: /get his résumé/ }),
  ).toBeInViewport({ ratio: 1 });
  await d.getByRole("button", { name: /available for OJT/ }).click();
  await expect(d.getByRole("log")).toContainText("Cebu");
});
