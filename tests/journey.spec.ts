import { test, expect } from "@playwright/test";

test("scroll depth reverses, video stays level and motion can be disabled", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/#home");
  const retreat = () =>
    page
      .locator(".accretion")
      .evaluate((el) =>
        Number(getComputedStyle(el).getPropertyValue("--retreat")),
      );
  await page.evaluate(() => scrollTo({ top: 380, behavior: "instant" }));
  await expect.poll(retreat).toBeGreaterThan(0.2);
  await page.locator("#nav a[href='#projects']").click();
  await expect.poll(retreat).toBeGreaterThan(0.8);
  const viewer = page.locator("#aero .viewer");
  await viewer.hover({ position: { x: 75, y: 85 } });
  await expect
    .poll(() => viewer.evaluate((el) => getComputedStyle(el).transform))
    .toContain("matrix3d");
  await viewer.locator(".prev").click();
  await expect(viewer).toHaveCSS("transform", "none");
  await viewer.locator(".next").click();
  await page.locator("#aero .study").click();
  await expect(page.locator("#aero-study")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#aero .study")).toBeFocused();
  // Focus returns before the case study finishes closing.
  await page.waitForFunction(
    () => !document.documentElement.matches(":active-view-transition"),
  );
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(retreat).toBe(0);
  await page.getByRole("button", { name: "Motion on" }).click();
  await page.evaluate(() => scrollTo({ top: 600, behavior: "instant" }));
  expect(await retreat()).toBe(0);
  await expect(page.locator("#safe .viewer")).toHaveCSS("opacity", "1");
});
for (const [section, heading] of [
  ["projects", "Selected projects"],
  ["about", "About me"],
]) {
  test(`direct #${section} links land below the header with motion on`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 1000 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/#" + section);
    const title = page.getByRole("heading", { name: heading, exact: true });
    await expect(title).toBeInViewport({ ratio: 1, timeout: 3000 });
    await expect(page.locator("header nav [aria-current]")).toHaveAttribute(
      "href",
      "#" + section,
    );
    expect((await title.boundingBox())!.y).toBeGreaterThanOrEqual(
      (await page.getByRole("banner").boundingBox())!.height,
    );
  });
}
