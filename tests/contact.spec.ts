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
    ["Resume PDF", "/Clark-Ardiente-Resume.pdf"],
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
    footer.getByRole("link", { name: "Resume PDF" }),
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
