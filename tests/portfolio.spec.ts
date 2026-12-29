import { test, expect } from "@playwright/test";

test("mobile menu is keyboard accessible and returns focus on Escape", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Toggle navigation" });
  await toggle.press("Enter");
  await expect(
    page.getByRole("link", { name: "Home", exact: true }),
  ).toBeFocused({ timeout: 1200 });
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(
    page.getByRole("navigation", { name: "Main menu" }),
  ).toBeHidden();
  await toggle.click();
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await expect(page).toHaveURL(/#projects$/);
  await expect(
    page.getByRole("navigation", { name: "Main menu" }),
  ).toBeHidden();
});

test("each project shows its source, live site and detailed case study", async ({
  page,
}) => {
  await page.goto("/#projects");
  for (const [name, repo, site, label] of [
    [
      "AeroDrop",
      "Rzenz/AeroDrop",
      "https://aerodropuclm.vercel.app/",
      "Marketplace",
    ],
    [
      "SafeDegrees",
      "Rzenz/SafeDegrees",
      "https://safedegrees.onrender.com/",
      "Dashboard",
    ],
    [
      "SynithAI",
      "VanquishVoid/SynithAI",
      "https://synithai.onrender.com/",
      "Web player",
    ],
  ]) {
    const project = page.getByRole("article", { name });
    const trigger = project.getByRole("button", { name: "Read case study" });
    await expect(project.getByRole("link", { name: label })).toHaveAttribute(
      "href",
      site,
    );
    await expect(project.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/" + repo,
    );
    await trigger.click();
    const modal = page.getByRole("dialog", { name });
    await expect(modal).toBeVisible();
    await expect(modal.getByRole("heading", { level: 3 })).toHaveCount(4);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  }
});
test("galleries support keyboard arrows, direct selection, wraparound and logo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#projects");
  const aero = page.getByRole("group", { name: "AeroDrop gallery" });
  await expect(
    aero.getByText("Choosing a drop zone · Explainer still"),
  ).toBeVisible();
  await aero.getByRole("button", { name: "Next image" }).click();
  await expect(
    aero.getByText("Our team presenting the capstone at UCLM"),
  ).toBeVisible();
  await aero.getByRole("button", { name: "Next image" }).click();
  await expect(aero.getByRole("img", { name: /parcel logo/ })).toBeVisible();
  await page.keyboard.press("End");
  await expect(aero.getByText("Video 4 of 4")).toBeVisible();
  await aero.getByRole("button", { name: "Back to photos" }).click();
  await expect(aero.getByText("Image 3 of 4")).toBeVisible();
  await page.keyboard.press("Home");
  await expect(aero.getByText("Image 1 of 4")).toBeVisible();
  await expect(
    aero.getByRole("button", { name: /Choosing a drop zone/ }),
  ).toBeFocused();
  const safe = page.getByRole("group", { name: "SafeDegrees gallery" });
  await safe.getByRole("button", { name: /our team with/i }).click();
  await expect(safe.getByText("Image 3 of 8")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(safe.getByText("Image 4 of 8")).toBeVisible();
  await safe
    .getByRole("button", { name: "The working prototype at our demonstration" })
    .click();
  await safe.getByRole("button", { name: "Previous image" }).click();
  await expect(safe.getByText("Video 8 of 8")).toBeVisible();
  await safe.getByRole("button", { name: "Next image" }).click();
  await expect(safe.getByText("Image 1 of 8")).toBeVisible();
});
test("resume download, reduced motion and contact work", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Motion off" }),
  ).toHaveAttribute("aria-pressed", "false");
  const file = page.waitForEvent("download");
  await page
    .getByRole("link", { name: "Download resume", exact: true })
    .click();
  expect((await file).suggestedFilename()).toBe("Clark-Ardiente-Resume.pdf");
  const pdf = await page.request.get("/Clark-Ardiente-Resume.pdf");
  expect((await pdf.body()).toString("ascii", 0, 5)).toBe("%PDF-");
  await page.getByRole("link", { name: "Contact me" }).click();
  const email = "krvlc.rdnt@gmail.com";
  await expect(page.getByRole("link", { name: email })).toHaveAttribute(
    "href",
    "mailto:" + email,
  );
  await page.getByRole("button", { name: "Copy email address" }).click();
  await expect(page.getByRole("status")).toHaveText("Email copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(email);
});

for (const name of ["AeroDrop", "SafeDegrees", "SynithAI"]) {
  test(
    name + " explainer plays on demand and pauses on switching to photos",
    async ({ page }) => {
      await page.goto("/#projects");
      const group = page.getByRole("group", { name: name + " gallery" });
      const video = group.locator("video");
      await expect(video).not.toHaveAttribute("src", /.+/);
      await group.getByRole("button", { name: "Watch explainer" }).click();
      await expect
        .poll(() => video.evaluate((el) => el.currentTime))
        .toBeGreaterThan(0);
      if (name !== "AeroDrop")
        await expect(video.locator("track")).toHaveAttribute(
          "src",
          "/" + name + ".vtt",
        );
      await group.getByRole("button", { name: "Back to photos" }).click();
      await expect(video).toBeHidden();
      expect(await video.evaluate((el) => el.paused)).toBe(true);
    },
  );
}
test("the black hole starts still with reduced motion and can resume and pause", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  // Isolate disk movement from the star field and pointer parallax.
  await page.addStyleTag({
    content:
      ".sky {transform: none !important} .stars, .nebula {display: none !important}",
  });
  const frame = () =>
    page.screenshot({ clip: { x: 775, y: 150, width: 360, height: 365 } });
  // Wait for the initial WebGL render and the compositor to present it.
  await expect(page.locator(".accretion.ready")).toBeVisible();
  const settle = () =>
    page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  await settle();
  const start = await frame();
  await page.waitForTimeout(220);
  expect((await frame()).equals(start)).toBe(true);
  const resume = page.getByRole("button", { name: "Motion off" });
  await resume.click();
  await expect.poll(async () => (await frame()).equals(start)).toBe(false);
  const moving = await frame();
  await expect.poll(async () => (await frame()).equals(moving)).toBe(false);
  await page.getByRole("button", { name: "Motion on" }).click();
  await settle();
  const still = await frame();
  await page.waitForTimeout(250);
  expect((await frame()).equals(still)).toBe(true);
  await resume.click();
  await expect.poll(async () => (await frame()).equals(still)).toBe(false);
});

test("galleries and studies still work without Canvas support", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/#projects");
  const project = page.getByRole("article", { name: "AeroDrop" });
  await project.getByRole("button", { name: "Next image" }).click();
  await expect(project.getByText("Image 2 of 4")).toBeVisible({
    timeout: 1400,
  });
  await project.getByRole("button", { name: "Read case study" }).click();
  await expect(page.getByRole("dialog", { name: "AeroDrop" })).toBeVisible();
});

test("mobile transcript stays in place and keeps native navigation keys", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/#aero");
  const gallery = page.getByRole("group", { name: "AeroDrop gallery" });
  const toggle = gallery.locator("summary");
  await toggle.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await toggle.focus();
  const top = (await toggle.boundingBox())!.y;
  await page.keyboard.press("Enter");
  await expect(gallery.locator(".transcript p")).toBeVisible();
  expect((await toggle.boundingBox())!.y).toBeCloseTo(top, 0);
  await page.keyboard.press("End");
  await expect(toggle).toBeFocused();
  await expect(gallery.getByText("Image 1 of 4")).toBeVisible();
});
