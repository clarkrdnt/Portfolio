import { test, expect } from "@playwright/test";

test("a blocked clipboard selects the address for manual copying", async ({
  page,
}) => {
  await page.goto("/#home");
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {
      throw new DOMException("Permission denied", "NotAllowedError");
    };
  });
  await page.getByRole("button", { name: "Copy email", exact: true }).click();
  const email = page.getByRole("link", { name: "krvlc.rdnt@gmail.com" });
  await expect(email).toBeFocused();
  await page.waitForTimeout(2800);
  await expect(page.getByRole("status")).toContainText("Email selected");
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(
    "krvlc.rdnt@gmail.com",
  );
});

test("contact stays within the screen when the animated layout changes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#contact");
  for (const width of [1440, 390, 320, 820]) {
    await page.setViewportSize({ width, height: 844 });
    await page
      .locator("#contact")
      .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    await expect(page.locator(".galaxy-orbit")).toBeInViewport({ ratio: 0.9 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await expect(
      page.getByRole("link", { name: "(+63) 949-350-9967" }),
    ).toBeInViewport();
  }
});

test("contact offers direct email, resume and profile links without a form", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#contact");
  const contact = page.getByRole("region", { name: /Let’s work together/i });
  await expect(contact).toBeInViewport();
  await expect(contact.locator("form")).toHaveCount(0);
  for (const [name, href] of [
    ["krvlc.rdnt@gmail.com", "mailto:krvlc.rdnt@gmail.com"],
    ["(+63) 949-350-9967", "tel:+639493509967"],
    ["View resume PDF", "/Clark-Ardiente-Resume.pdf"],
    ["GitHub", "https://github.com/clarkrdnt"],
    ["LinkedIn", "https://www.linkedin.com/in/clarkrdnt/"],
  ]) {
    await expect(contact.getByRole("link", { name })).toHaveAttribute(
      "href",
      href,
    );
  }
  await expect(contact.getByText("Open for OJT · Cebu, PH")).toBeVisible();
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link")).toHaveCount(6);
  await expect(footer).not.toContainText("Credits");
  await expect(
    footer.getByRole("link", { name: "Download resume PDF" }),
  ).toHaveAttribute("download", "");
  await footer.getByRole("link", { name: "Skills" }).click();
  await expect(page).toHaveURL(/#skills$/);
});

test("case navigation keeps the original reading position and focus", async ({
  page,
}) => {
  await page.goto("/#aero");
  const trigger = page.locator("#aero .study");
  await trigger.focus();
  const y = await page.evaluate(() => scrollY);
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Next case study, SafeDegrees" })
    .click();
  await expect(page.getByRole("dialog", { name: "SafeDegrees" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await expect(page.locator(".transcript")).toHaveCount(3);
  await expect(page.locator("video track")).toHaveCount(3);
});

test("motion off survives a reload on a low power phone", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 2 }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#home");
  await page.getByRole("button", { name: "Motion on" }).click();
  await page.goto("/?intro-test");
  await expect(page.getByRole("button", { name: "Motion off" })).toBeVisible();
  await expect(page.locator(".merger")).toHaveCount(0);
  await expect
    .poll(() =>
      page.locator(".accretion").evaluate((el: HTMLCanvasElement) => el.width),
    )
    .toBeLessThanOrEqual(840);
});

test("chat stays clear of the footer and header controls across breakpoints", async ({
  page,
}) => {
  await page.goto("/#home");
  await page.evaluate(() => document.fonts.ready);
  const chat = page.getByRole("button", { name: /Ask Clark/ });
  for (const width of [1280, 1024, 961, 820, 761, 760, 390, 320, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() =>
      scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      }),
    );
    await expect(page.locator(".colophon")).toBeInViewport();
    await expect(chat).toBeInViewport({ ratio: 1 });
    const corner = (await chat.boundingBox())!;
    expect(corner.x + corner.width).toBeGreaterThan(width - 48);
    expect(corner.y + corner.height).toBeGreaterThan(730);
    const collisions = await chat.evaluate((el) => {
      const b = el.getBoundingClientRect();
      return [
        ...document.querySelectorAll(
          "header a,header button,footer a,.colophon span",
        ),
      ]
        .filter((n) => {
          const r = n.getBoundingClientRect();
          return (
            n !== el &&
            r.width &&
            r.right > b.left &&
            r.left < b.right &&
            r.top < b.bottom &&
            r.bottom > b.top
          );
        })
        .map((n) => n.className || n.tagName);
    });
    expect(collisions, "width " + width).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await chat.click();
  const panel = page.getByRole("dialog", { name: "???" });
  const draft = panel.getByRole("textbox");
  await draft.fill("Draft");
  await panel.getByRole("button", { name: "Minimize chat" }).click();
  const restore = panel.getByRole("button", { name: "Restore chat" });
  for (const width of [1440, 820, 390, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(restore).toBeInViewport();
    await expect
      .poll(() =>
        panel.evaluate((el) => {
          const r = el.getBoundingClientRect(),
            slot = document.querySelector(".ask-orb")!.getBoundingClientRect();
          return Math.max(
            Math.abs(r.x - slot.x),
            Math.abs(r.y - slot.y),
            Math.abs(r.width - slot.width),
          );
        }),
      )
      .toBeLessThan(1);
  }
  await restore.focus();
  await page.keyboard.press("Tab");
  await expect(page.locator(".bar .resume")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(restore).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(draft).toHaveValue("Draft");
});
