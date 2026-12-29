import { expect, test } from "@playwright/test";

test("shared case studies reopen on reload and close to the linked project", async ({
  page,
}) => {
  await page.goto("/#safe-study");
  const reader = page.getByRole("dialog", { name: "SafeDegrees" });
  await expect(reader).toBeVisible();
  await page.reload();
  await expect(
    reader.getByRole("button", { name: "Close case study" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/#safe$/);
  await expect(page.locator("#safe .study")).toBeFocused();
  await expect(page.locator("#safe .study")).toBeInViewport();
  await page.goto("/#%E0%A4%A");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("one history entry follows the current case and returns to the original gallery", async ({
  page,
}) => {
  await page.goto("/#aero");
  const trigger = page.locator("#aero .study");
  await page.locator("#aero .viewer .next").click();
  const caption = page.locator("#aero .caption");
  const before = await caption.innerText();
  await trigger.focus();
  const y = await page.evaluate(() => scrollY);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#aero-study$/);
  await page.getByRole("button", { name: /Previous case study/ }).click();
  await expect(page).toHaveURL(/#synith-study$/);
  await page.getByRole("button", { name: /Next case study/ }).click();
  await page.getByRole("button", { name: /Next case study/ }).click();
  await expect(page).toHaveURL(/#safe-study$/);
  await page.goBack();
  await expect(page).toHaveURL(/#aero$/);
  await expect(trigger).toBeFocused();
  await page.goForward();
  await expect(page.getByRole("dialog", { name: "SafeDegrees" })).toBeVisible();
  await page.getByRole("button", { name: "Close case study" }).click();
  await expect(trigger).toBeFocused();
  await expect(page).toHaveURL(/#aero$/);
  expect(await page.evaluate(() => scrollY)).toBe(y);
  expect(await caption.innerText()).toBe(before);
});

test("copy link omits query data and offers a selected URL if clipboard access fails", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/?preview=1#safe-study");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  const copy = page.getByRole("button", { name: "Copy case study link" });
  await copy.click();
  const url = new URL("/#safe-study", page.url()).href;
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText(
    "Link copied",
  );
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await copy.click();
  const field = page.getByRole("textbox", { name: "Case study link" });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(url);
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(url);
});
