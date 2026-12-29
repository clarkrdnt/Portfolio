import { test, expect } from "@playwright/test";

test("visitors can jump directly to evidence by keyboard", async ({ page }) => {
  await page.goto("/#home");
  await page.keyboard.press("Alt+j");
  const jump = page.getByRole("dialog", { name: "Jump to" });
  await expect(jump).toBeVisible();
  await jump.getByRole("link", { name: /SafeDegrees/ }).click();
  await expect(jump).toBeHidden();
  await expect(page).toHaveURL(/#safe$/);
  await expect(page.locator("#safe .project-role")).toBeInViewport();
  await page.keyboard.press("Alt+j");
  await page.keyboard.press("1");
  await expect(page).toHaveURL(/#home$/);
  await expect(page.locator(".intro .availability strong")).toHaveText(
    "Available for Internship (OJT)",
  );
  await expect(page.locator(".project-copy .outcome")).toHaveCount(3);
});

test("mobile visitors can dismiss shortcuts back to the menu button", async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto("/#home");
  const menu = page.locator(".menu");
  await menu.click();
  const trigger = page.locator("#nav .jump-trigger");
  await expect(trigger).toBeInViewport({ ratio: 1 });
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "Jump to" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
});

test("chat suggests the section in view without changing a draft or answer", async ({
  page,
}) => {
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.getByRole("dialog", { name: "???", exact: true });
  await chat.getByRole("button", { name: /available for OJT/ }).click();
  await expect(chat.locator(".follow button")).toHaveCount(2);
  const draft = chat.getByRole("textbox");
  await draft.fill("What about");
  await draft.press("Alt+j");
  await expect(page.getByRole("dialog", { name: "Jump to" })).toHaveCount(0);
  await page
    .locator("#safe")
    .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await expect(chat.locator(".follow")).toContainText("SafeDegrees");
  await expect(draft).toHaveValue("What about");
  await expect(chat.locator(".reply")).toHaveCount(1);
});

test("phone profile links to the featured capstone and leaves the hero unobstructed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/#home");
  const trigger = page.getByRole("button", { name: /View profile$/ });
  await trigger.click();
  const profile = page.getByRole("dialog", { name: /Lurinylle/ });
  await expect(profile).toContainText("Open for OJT");
  await expect(profile).toContainText("Flutter");
  await expect(
    profile.getByRole("link", { name: "Contact me" }),
  ).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".ask-orb")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await profile.getByRole("link", { name: /Explore AeroDrop/ }).click();
  await expect(page).toHaveURL(/#aero$/);
  await expect(page.locator("#aero .project-role")).toBeInViewport();
});

test("the corner orb keeps controls clear while browsing", async ({ page }) => {
  await page.goto("/#home");
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [568, 320],
    [768, 1024],
    [1024, 768],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    for (const id of [
      "home",
      "projects",
      "aero",
      "safe",
      "synith",
      "skills",
      "about",
      "contact",
    ]) {
      await page
        .locator("#" + id)
        .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      const conflicts = await page.locator(".ask-orb").evaluate((el) => {
        const orb = el.getBoundingClientRect();
        return [
          ...document.querySelectorAll(
            "main a,main button,main input,footer a, .colophon span,.return-top",
          ),
        ]
          .filter((node) => {
            const r = node.getBoundingClientRect();
            return (
              r.width &&
              r.height &&
              r.top < orb.bottom &&
              r.bottom > orb.top &&
              r.right > orb.left &&
              r.left < orb.right &&
              document
                .elementFromPoint(
                  (Math.max(r.left, orb.left) + Math.min(r.right, orb.right)) /
                    2,
                  (Math.max(r.top, orb.top) + Math.min(r.bottom, orb.bottom)) /
                    2,
                )
                ?.closest(".chat-slot")
            );
          })
          .map((node) => node.className || node.tagName);
      });
      expect.soft(conflicts, width + "px " + id).toEqual([]);
    }
  }
});

test("focused chat choices refresh after keyboard focus leaves the group", async ({
  page,
}) => {
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.locator("dialog.unknown");
  const choice = chat.locator(".choices button").first();
  await choice.focus();
  await page
    .locator("#safe")
    .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await expect(choice).toBeFocused();
  await chat.getByRole("textbox").focus();
  await expect(chat.locator(".choices")).toContainText("SafeDegrees");
});

test("hover previews the profile without stealing focus and lets visitors inspect the portrait", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/#home");
  const trigger = page.locator(".profile-trigger");
  const profile = page.getByRole("region", { name: "Profile overview" });
  const resume = page
    .getByRole("banner")
    .getByRole("link", { name: "Download resume" });
  await resume.focus();
  await trigger.hover();
  await expect(profile).toBeVisible({ timeout: 1600 });
  await expect(resume).toBeFocused();
  await expect(profile).toContainText("University of Cebu");
  await profile.getByRole("link", { name: /Explore AeroDrop/ }).hover();
  const photo = page.locator(".identity .portrait");
  await photo.hover();
  await photo.click();
  const viewer = page.getByRole("dialog", { name: "Profile photo" });
  await expect(viewer.getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await page.mouse.move(10, 10);
  await expect(profile).toBeHidden();
  await trigger.hover();
  await expect(profile).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(profile).toBeHidden();
  await expect(trigger).not.toBeFocused();
});

test("keyboard and touch visitors can view the portrait and return to the profile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#home");
  const trigger = page.locator(".profile-trigger");
  await trigger.press("Enter");
  const profile = page.locator("#profile");
  const photo = profile.getByRole("button", { name: "View profile photo" });
  await photo.press("Enter");
  const viewer = page.getByRole("dialog", { name: "Profile photo" });
  await expect(viewer.getByRole("img")).toBeInViewport({ ratio: 1 });
  await viewer.getByRole("button", { name: "Close photo" }).click();
  await expect(photo).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("hover follows a partly scrolled introduction and stays open across the gap", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/#home");
  await page.evaluate(() => document.fonts.ready);
  const name = page.locator(".profile-trigger");
  await name.evaluate((el) =>
    scrollBy({
      top: el.getBoundingClientRect().top - 200,
      behavior: "instant",
    }),
  );
  await name.hover();
  const preview = page.getByRole("region", { name: "Profile overview" });
  await expect(preview).toBeInViewport({ ratio: 1, timeout: 1500 });
  const panel = (await preview.boundingBox())!;
  const identity = (await page.locator(".identity").boundingBox())!;
  expect(panel.y).toBeGreaterThanOrEqual(identity.y + identity.height);
  await page.mouse.move(
    identity.x + 100,
    (identity.y + identity.height + panel.y) / 2,
  );
  // A slow mouse crossing must outlast the dismissal delay.
  await page.waitForTimeout(420);
  await expect(preview).toBeVisible();
  await preview.getByRole("link", { name: /Explore AeroDrop/ }).click();
  await expect(page).toHaveURL(/#aero$/);
  await expect(preview).toBeHidden();
});
