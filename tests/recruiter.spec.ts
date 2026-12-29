import { readFile } from "node:fs/promises";
import { test, expect, type Download } from "@playwright/test";

async function expectPdf(download: Download, filename: string) {
  expect(download.suggestedFilename()).toBe(filename);
  const file = await readFile(await download.path());
  expect(file.toString("ascii", 0, 5)).toBe("%PDF-");
}

test("home shortcuts download the resume and copy the contact address", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/#home");
  const home = page.locator("#home");
  const download = page.waitForEvent("download");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Download resume" })
    .click();
  await expectPdf(await download, "Clark-Ardiente-Resume.pdf");
  await expect(page.locator(".download-feedback")).toHaveText(
    "Résumé download requested",
  );
  await home.getByRole("button", { name: "Copy email" }).click();
  await expect(home.getByText("Email copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "krvlc.rdnt@gmail.com",
  );
});
test("timeline links point to projects with explicit roles", async ({
  page,
}) => {
  await page.goto("/#about");
  await expect(page.getByRole("heading", { name: "How I work" })).toBeVisible();
  const timeline = page.getByRole("region", {
    name: "Education & project experience",
  });
  for (const name of ["SynithAI", "SafeDegrees", "AeroDrop"]) {
    await timeline.getByRole("link", { name }).click();
    const project = page.getByRole("article", { name });
    await expect(project.locator(".project-role")).toBeInViewport();
  }
});
test("recruiters can inspect the team test case and download the separate portfolio QA report", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#aero");
  const proof = page
    .getByRole("article", { name: "AeroDrop" })
    .getByRole("link", { name: /CASE-025/ });
  await expect(proof).toHaveAttribute(
    "href",
    /change_password_case_025_test\.dart$/,
  );
  await page
    .getByRole("article", { name: "AeroDrop" })
    .getByRole("button", { name: "Read case study" })
    .click();
  const dialog = page.getByRole("dialog", { name: "AeroDrop" });
  await expect(dialog.getByRole("link", { name: /CASE-025/ })).toHaveAttribute(
    "href",
    /change_password_case_025_test\.dart$/,
    { timeout: 1800 },
  );
  await page.keyboard.press("Escape");
  await page.goto("/#skills");
  const tools = page.getByText("More tools", { exact: true });
  await tools.press("Enter");
  await expect(
    page.locator("#skills details").getByText("Figma", { exact: true }),
  ).toBeVisible();
  const download = page.waitForEvent("download", { timeout: 4000 });
  await page.getByRole("link", { name: "Portfolio QA report (PDF)" }).click();
  await expectPdf(await download, "Clark-Ardiente-QA.pdf");
});
test("compact footer keeps its five links together and returns to the top", async ({
  page,
}) => {
  await page.goto("/#contact");
  const footer = page.getByRole("contentinfo");
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 780 });
    const positions = await footer
      .locator("nav a")
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    expect(Math.max(...positions) - Math.min(...positions)).toBeLessThan(2);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await footer.getByRole("link", { name: "Back to top" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
});

test("mobile stars and disk continue after the intro and respect the pause control", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "no-preference",
  });
  try {
    await page.goto("http://127.0.0.1:5175/?intro=1");
    const skip = page.getByRole("button", { name: "Skip intro" });
    await expect(skip).toBeVisible();
    await expect(skip).toBeHidden({ timeout: 9000 });
    // Sample the foreground canvas before WebGL discards the frame. The disk
    // and CSS stars move independently and could mask a blank layer.
    const stars = page.locator(".space .stars");
    const starsAreMoving = () =>
      stars.evaluate(async (canvas: HTMLCanvasElement) => {
        const sample = document.createElement("canvas");
        sample.width = canvas.width;
        sample.height = canvas.height;
        const ctx = sample.getContext("2d", { willReadFrequently: true })!;
        let first: Uint8ClampedArray | undefined;
        for (let i = 0; i < 12; i++) {
          await new Promise(requestAnimationFrame);
          ctx.clearRect(0, 0, sample.width, sample.height);
          ctx.drawImage(canvas, 0, 0);
          const pixels = ctx.getImageData(
            0,
            0,
            sample.width,
            sample.height,
          ).data;
          if (!pixels.some((value) => value > 0)) continue;
          const previous = first;
          if (previous && pixels.some((value, i) => value !== previous[i]))
            return true;
          first = pixels;
        }
        return false;
      });
    await expect.poll(starsAreMoving).toBe(true);
    const scriptBytes = await page.evaluate(() =>
      (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
        .filter((resource) => new URL(resource.name).pathname.endsWith(".js"))
        .reduce((bytes, resource) => bytes + resource.decodedBodySize, 0),
    );
    expect(scriptBytes).toBeLessThan(200_000);
    await expect(page.locator(".accretion.ready")).toBeVisible();
    const scene = page.locator(".space .celestial");
    await expect(scene.locator("img")).toHaveCount(2);
    const count = () =>
      scene.evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.playState === "running").length,
      );
    await expect.poll(count).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Motion on" }).click();
    await expect.poll(count).toBe(0);
    expect(await starsAreMoving()).toBe(false);
    await page.getByRole("button", { name: "Motion off" }).click();
    await expect.poll(starsAreMoving).toBe(true);
  } finally {
    await page.close();
  }
});

for (const [project, seconds, source] of [
  ["AeroDrop", 41, "change_password_case_025_test.dart"],
  ["SafeDegrees", 44, "esp32_temp_alarm.ino#L460"],
  ["SynithAI", 42, "6132b6085106b4c5c6c226c00a7d8291d32333d7"],
] as const) {
  test(
    project +
      " offers evidence and an on-site walkthrough without contacting the demo",
    async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      let requested = false;
      await page.context().route("https://*.onrender.com/**", (route) => {
        requested = true;
        return route.abort();
      });
      await page.goto("/#projects");
      const card = page.getByRole("article", { name: project });
      const film = card.locator("video");
      await page.evaluate(() => document.fonts.ready);
      await card.evaluate((el) =>
        el.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      const viewer = (await card.locator(".viewer").boundingBox())!;
      expect(viewer.y + viewer.height / 2).toBeLessThan(844);
      await expect(card.locator(".case-proof")).toHaveAttribute(
        "href",
        new RegExp(source + "$"),
        { timeout: 1500 },
      );
      await expect(film).not.toHaveAttribute("src", /.+/);
      const watch = card.getByRole("button", { name: /Watch demo/ });
      await expect(watch).toHaveCount(1);
      await expect(watch).toContainText("0:" + seconds);
      await watch.press("Enter");
      await expect(film).toBeFocused();
      await expect
        .poll(() => film.evaluate((v) => v.currentTime))
        .toBeGreaterThan(0);
      await card.getByRole("button", { name: "Back to photos" }).click();
      await expect(film).toBeHidden();
      expect(await film.evaluate((v) => v.paused)).toBe(true);
      expect(requested).toBe(false);
      await page.setViewportSize({ width: 320, height: 568 });
      await expect(watch.getByText("0:" + seconds)).toBeVisible();
    },
  );
}
