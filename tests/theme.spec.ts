import { test, expect } from "@playwright/test";

test("Deep Space defaults on light devices, Dawn persists, System follows device changes", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/#home");
  const root = page.locator("html");
  await expect(root).toHaveCSS("color-scheme", "dark");
  const button = page.getByRole("button", { name: /Choose theme/ });
  await button.click({ timeout: 3500 });
  await expect(page.getByRole("radio", { name: "Deep Space" })).toBeChecked();
  await page.getByRole("radio", { name: "Cosmic Dawn" }).check();
  await expect(root).toHaveCSS("color-scheme", "light");
  await expect(page.locator(".theme-wave")).toHaveCount(0);
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.reload();
  await expect(root).toHaveCSS("color-scheme", "light");
  await button.click();
  const choice = page.getByRole("radio", { name: "System" });
  await choice.check();
  await expect(root).toHaveCSS("color-scheme", "dark");
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await expect(root).toHaveCSS("color-scheme", "light");
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await expect(choice).toBeHidden();
  await page.reload();
  await expect(root).toHaveCSS("color-scheme", "light");
});

test("invalid or blocked storage keeps the default and permits an in-memory switch", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("portfolio-theme", "unsupported");
    Storage.prototype.setItem = () => {
      throw new DOMException("blocked");
    };
  });
  await page.goto("/#home");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.getByRole("button", { name: /Choose theme/ }).click();
  await page.getByRole("radio", { name: "Cosmic Dawn" }).check();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
});

test("mobile picker fits the menu, keeps the encounter dark and restores Dawn", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.route("**/api/music", (r) => r.abort());
  await page.goto("/#home");
  const menu = page.getByRole("button", { name: "Toggle navigation" });
  await menu.click();
  const dawn = page.getByRole("radio", { name: "Cosmic Dawn" });
  await dawn.check();
  await expect(page.locator("#nav")).toBeVisible();
  await expect(page.locator("#theme-picker")).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(page.locator("#theme-picker")).toBeInViewport({ ratio: 1 });
  await menu.click();
  for (let i = 0; i < 5; i++)
    await page.locator(".orbit-surface").press("Enter");
  const encounter = page.locator("dialog.encounter");
  await expect(encounter).toBeVisible();
  await expect(encounter).toHaveCSS("color-scheme", "dark");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "#03050e",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "#f3f6fc",
  );
  await expect(encounter).toBeHidden();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  await expect(page.locator(".unknown")).toHaveCSS("color-scheme", "light");
});

test("theme switches reuse the live disk, viewing angle and motion setting", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#home");
  const disk = await page.locator(".accretion.ready").elementHandle();
  const angle = page.locator("#angle");
  await angle.press("ArrowRight");
  const value = await angle.inputValue();
  await page.locator(".theme-toggle").click();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator(".theme-wave")).toHaveCount(1);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Escape");
  await page.locator(".motion").click();
  await expect(page.locator(".theme-wave")).toHaveCount(0, { timeout: 1200 });
  await expect(page.locator("html")).toHaveClass(/paused/);
  await page.locator(".theme-toggle").click();
  await page.getByRole("radio", { name: "Cosmic Dawn" }).check();
  await expect(page.locator(".theme-wave")).toHaveCount(0);
  await expect(angle).toHaveValue(value);
  expect(
    await disk!.evaluate(
      (el) => el === document.querySelector(".accretion.ready"),
    ),
  ).toBe(true);
});
