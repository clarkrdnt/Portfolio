import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
});
test("pause, resume, skip and replay preserve one answer", async ({ page }) => {
  const d = page.locator("dialog.unknown");
  const click = (name: string) =>
    d.getByRole("button", { name, exact: true }).click({ timeout: 3500 });
  await click("Voice off");
  await d.getByRole("button", { name: /available for OJT/ }).click();
  const reply = d.locator(".reply");
  await expect(reply).toContainText("unwritten");
  await click("Pause voice");
  const text = await reply.innerText();
  await page.waitForTimeout(2300);
  expect(await reply.innerText()).toEqual(text);
  await click("Resume voice");
  await expect(reply).toContainText("open to");
  await click("Show full answer");
  await expect(reply).toContainText("required hours");
  await click("Replay answer");
  await expect(d.getByRole("button", { name: "Pause voice" })).toBeVisible();
  await expect(reply).toHaveCount(1);
  await click("Voice on");
  await expect(d.locator(".follow button")).toHaveCount(2);
  await d.locator(".follow button").first().click();
  await expect(d.locator(".reply")).toHaveCount(2);
});
test("move the panel and get relevant project guidance", async ({ page }) => {
  const d = page.locator("dialog.unknown");
  const before = await d.boundingBox();
  const grip = await d.locator(".topline h2").boundingBox();
  await page.mouse.move(grip!.x + 9, grip!.y + 8);
  await page.mouse.down();
  await page.mouse.move(grip!.x - 230, grip!.y + 8, { steps: 8 });
  await page.mouse.up();
  expect((await d.boundingBox())!.x).toBeLessThan(before!.x - 180);
  await page
    .locator("#safe")
    .evaluate((el) =>
      el.scrollIntoView({ block: "start", behavior: "instant" }),
    );
  await expect(d.locator(".choices")).toContainText("SafeDegrees");
  await d.locator(".choices button").first().click();
  await expect(d.locator(".reply")).toContainText("ESP32");
});
test("mobile sheet has accessible size controls and restores from an orb", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const d = page.locator("dialog.unknown");
  const click = (name: string) =>
    d.getByRole("button", { name, exact: true }).click({ timeout: 2500 });
  await click("Expand chat");
  await expect
    .poll(async () => (await d.boundingBox())!.height)
    .toBeGreaterThan(650);
  await click("Compact chat");
  await click("Minimize chat");
  await expect
    .poll(async () => (await d.boundingBox())!.width)
    .toBeLessThan(80);
  await click("Restore chat");
  await expect(d.getByRole("textbox")).toBeVisible();
});

test("vertical dragging snaps the sheet, and cancellation keeps its size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const grip = page.locator(".grip");
  async function drag(distance: number, cancel = false) {
    const bounds = await grip.boundingBox();
    const x = bounds!.x + 90,
      y = bounds!.y + 10;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + distance, { steps: 6 });
    if (cancel)
      await grip.dispatchEvent("pointercancel", {
        pointerId: 1,
        isPrimary: true,
      });
    await page.mouse.up();
  }
  await drag(-185);
  await expect(grip).toHaveAttribute("aria-expanded", "true");
  await drag(190, true);
  await expect(grip).toHaveAttribute("aria-expanded", "true");
  await drag(190);
  await expect(grip).toHaveAttribute("aria-expanded", "false");
  await drag(125);
  await expect(
    page.getByRole("button", { name: "Restore chat" }),
  ).toBeVisible();
});
test("voice preference survives reload without auto-playing a greeting", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Voice off" }).click();
  await page.reload();
  const requests: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.endsWith(".mp3")) requests.push(r.url());
  });
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  await expect(page.getByRole("button", { name: "Voice on" })).toBeVisible();
  expect(requests).toEqual([]);
});
test("playing a gallery video interrupts narration and exposes all the text", async ({
  page,
}) => {
  const d = page.locator("dialog.unknown");
  await d.getByRole("button", { name: "Voice off" }).click();
  await d.getByRole("button", { name: /available for OJT/ }).click();
  await expect(d.locator(".reply")).toContainText("unwritten");
  await page
    .locator("#aero .watch")
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(d.getByRole("button", { name: "Replay answer" })).toBeVisible();
  await expect(d.locator(".reply")).toContainText("required hours");
});

test("the Projects introduction and facts follow one uninterrupted recording", async ({
  page,
}) => {
  const d = page.locator("dialog.unknown");
  const tracks: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(".mp3"))
      tracks.push(new URL(request.url()).pathname);
  });
  await d.getByRole("button", { name: "Voice off" }).click();
  await d.getByRole("button", { name: /What has Clark built/ }).click();
  const answer = d.locator(".reply p");
  await expect(answer).toHaveText("I see three works in his orbit.");
  await expect(answer).toContainText("AeroDrop", { timeout: 6500 });
  await expect(answer).not.toContainText("SafeDegrees");
  await expect(answer).toContainText("SafeDegrees", { timeout: 6500 });
  await expect(answer).toContainText("SynithAI", { timeout: 7000 });
  await expect(d.getByRole("button", { name: "Replay answer" })).toBeVisible({
    timeout: 10000,
  });
  await expect(answer).toContainText(
    "Which project would you like to explore?",
  );
  expect([
    ...new Set(tracks.filter((path) => !path.endsWith("/welcome.mp3"))),
  ]).toEqual(["/kore/projects.mp3"]);
});
