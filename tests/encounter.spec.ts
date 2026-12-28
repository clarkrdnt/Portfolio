import { test, expect } from "@playwright/test";
test("five taps center the rendered disk on screen, including after rotation", async ({
  page,
}) => {
  await page.route("**/api/music", (route) => route.fulfill({ status: 503 }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#home");
  const surface = page.locator(".orbit-surface");
  for (let i = 0; i < 5; i++) await surface.click();
  const disk = page.locator("dialog.encounter .accretion");
  await expect(disk).toBeVisible();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    const canvas = (await disk.boundingBox())!;
    // The visible center comes from disk.frag, not the canvas midpoint.
    const x = canvas.x + (canvas.width * 1245) / 1672;
    const y = canvas.y + (canvas.height * 471) / 941;
    expect.soft(Math.abs(x - width / 2), "x at " + width).toBeLessThan(1);
    expect.soft(Math.abs(y - height / 2), "y at " + width).toBeLessThan(1);
  }
});

for (const mobile of [false, true]) {
  test(
    "five taps, one-on-one, then relock " + (mobile ? "phone" : "desktop"),
    async ({ browser }) => {
      const p = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1440, height: 900 },
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      try {
        let calls = 0;
        let starts = 0;
        await p.route("**/api/music", (r) => {
          starts++;
          return r.fulfill({ status: 503 });
        });
        await p.route("**/api/orbit", async (route) => {
          calls++;
          const code = route.request().postDataJSON().code;
          if (code !== "test") return route.fulfill({ status: 403 });
          return route.fulfill({
            json: {
              likes: "Example",
              nicknames: "Sample names",
              birthday: "Sample date",
              family: "Example",
              languages: "Example",
              pets: "Sample pet",
              admiration: "Example",
              hobbies: "Example",
              music: "Example",
            },
          });
        });
        await p.goto("http://127.0.0.1:5175/#home");
        const h = p.locator(".orbit-surface"),
          d = p.locator("dialog.encounter");
        await expect(h).toBeVisible();
        if (!mobile) {
          await p.getByRole("button", { name: /Ask Clark/ }).click();
          await p.getByRole("button", { name: "Minimize chat" }).click();
        }
        const tap = () => (mobile ? h.tap() : h.click());
        const before = (await h.boundingBox())!;
        const x = before.x + before.width / 2,
          y = before.y + before.height / 2;
        await p.mouse.move(x, y);
        await p.mouse.down();
        await p.mouse.move(x + 45, y);
        await p.mouse.up();
        for (let i = 0; i < 4; i++) await tap();
        await expect(d).toBeHidden();
        expect(starts).toBe(0);
        await tap();
        await expect.poll(() => starts).toBe(1);
        await expect(d).toBeVisible();
        expect(calls).toBe(0);
        const input = d.locator(".exchange input");
        const ask = async (value: string) => {
          await input.fill(value);
          await input.press("Enter");
        };
        const volume = d.getByRole("slider", { name: "Music volume" });
        await expect(volume).toBeHidden();
        const music = d.locator(".bgm");
        await expect(music).toBeHidden();
        await ask("incorrect");
        await expect(d.getByRole("status")).toContainText("match");
        await expect(music).toBeHidden();
        await ask("test");
        await expect(music).toBeVisible();
        await expect(volume).toBeVisible();
        await expect(volume).toHaveAttribute("aria-valuetext", "35%");
        await volume.press("End");
        await expect(volume).toHaveAttribute("aria-valuetext", "100%");
        await expect(music).toHaveAttribute("aria-pressed", "false");
        await expect(d.getByText("Music", { exact: true })).toBeVisible();
        expect(
          await d
            .locator(".topics button")
            .evaluateAll((nodes) =>
              nodes.every((n) => n.scrollWidth <= n.clientWidth + 1),
            ),
        ).toBe(true);
        if (mobile) {
          await d.getByRole("button", { name: "More topics" }).tap();
          await expect
            .poll(() => d.locator(".topics").evaluate((el) => el.scrollLeft))
            .toBeGreaterThan(0);
        }
        await ask("Does he have pets?");
        await expect(
          d.getByRole("button", { name: "Pets", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
        await expect(d.getByRole("status")).toHaveText("Sample pet");
        await ask("When is his birthday?");
        await expect(d.getByRole("status")).toHaveText("Sample date");
        await ask("What does his family call him?");
        await expect(d.getByRole("status")).toHaveText("Sample names");
        await d.getByText("Nicknames", { exact: true }).click();
        await expect(d.getByRole("status")).toHaveText("Sample names");
        expect(calls).toBe(2);
        for (let i = 0; i < 4; i++) await tap();
        await expect(d).toBeVisible();
        await tap();
        await expect(d).toBeHidden();
        await expect(h).toBeFocused();
        if (!mobile) {
          await p.getByRole("button", { name: "Restore chat" }).click();
          await p.getByRole("button", { name: "Close chat" }).click();
        }
        for (let i = 0; i < 5; i++) await h.press("Enter");
        await expect(input).toHaveAttribute("type", "password");
        await expect(input).toHaveValue("");
        await expect(music).toBeHidden();
        await expect(d.locator(".topics button")).toHaveCount(0);
        for (let i = 0; i < 5; i++) await h.press("Enter");
        await expect(d).toBeHidden();
        for (let i = 0; i < 5; i++) await tap();
        await expect(d).toBeVisible();
        await tap();
        await p.keyboard.press("Escape");
        await expect(d).toBeHidden();
        for (let i = 0; i < 4; i++) await tap();
        await expect(d).toBeHidden();
        await tap();
        await d.getByRole("button", { name: "Return to portfolio" }).click();
        await expect(h).toBeVisible();
      } finally {
        await p.close();
      }
    },
  );
}

test("typed replies stop on a new question and on exit", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const music = "A short melody drifts across the stars. The last note fades.";
  await page.route("**/api/orbit", (r) =>
    r.fulfill({ json: { music, pets: "One cat." } }),
  );
  await page.goto("/#home");
  const h = page.locator(".orbit-surface");
  for (let i = 0; i < 5; i++) await h.press("Enter");
  const d = page.locator(".encounter"),
    status = d.getByRole("status");
  await d.locator(".exchange input").fill("test");
  await d.locator(".exchange input").press("Enter");
  const play = d.getByRole("button", { name: "Music", exact: true });
  await play.click();
  await expect(status).toHaveText(/^A short.{0,40}$/, { timeout: 1500 });
  await d.getByRole("button", { name: "Pets" }).click();
  await expect(status).toHaveText("One cat.");
  await expect(status).not.toHaveAttribute("aria-busy", "true");
  await play.click();
  await expect(status).toHaveAttribute("aria-busy", "true");
  await page.keyboard.press("Escape");
  await expect(d.locator(".exchange p")).toHaveText("");
  await expect(d.locator(".exchange p")).not.toHaveAttribute("data-rest", /.+/);
});

test("Admiration offers a hint and only reveals the clue after typing", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const hint = "The first light after the rain shines through the clouds.";
  await page.route("**/api/orbit", (r) =>
    r.fulfill({
      json: { admiration: "Someone.", hint, morse: ".-", pets: "One cat." },
    }),
  );
  await page.goto("/#home");
  const h = page.locator(".orbit-surface");
  for (let i = 0; i < 5; i++) await h.press("Enter");
  const d = page.locator(".encounter"),
    input = d.locator(".exchange input"),
    choice = d.getByRole("button", { name: "Hint", exact: true }),
    clue = d.locator(".morse");
  await input.fill("test");
  await input.press("Enter");
  const admiration = d.getByRole("button", { name: "Admiration" });
  await expect(admiration).toBeVisible();
  await expect(choice).toBeHidden();
  await admiration.click();
  await expect(choice).toBeInViewport({ ratio: 1 });
  const star = (await choice.boundingBox())!;
  const panel = (await d.locator(".exchange").boundingBox())!;
  expect(star.y + star.height).toBeLessThan(panel.y);
  await expect(choice.locator("svg")).toBeVisible();
  await choice.click({ timeout: 1800 });
  await expect(d.locator(".hint")).toHaveAttribute("inert", "", {
    timeout: 700,
  });
  await expect(clue).toBeEmpty();
  await expect(d.locator(".hint")).toBeHidden();

  await expect(d.locator(".exchange p")).toHaveAttribute("aria-busy", "true");
  await expect(clue).toBeEmpty();
  const sky = d.locator(".sunbreak");
  await expect(sky).toBeVisible();
  await expect(clue).toHaveText(".-");
  await expect(d.locator(".exchange p")).toHaveText(hint);
  await d.getByText("Pets", { exact: true }).click();
  await expect(clue).toBeEmpty();
  await expect(sky).toBeHidden();
  await expect(choice).toBeHidden();
  await admiration.click();
  await choice.click();
  await d.getByText("Pets", { exact: true }).click();
  await expect(choice).toBeHidden();
  await expect(d.locator(".exchange p")).toHaveText("One cat.");
  await admiration.click();
  await choice.click();
  await page.keyboard.press("Escape");
  await expect(d.locator(".exchange p")).toBeEmpty();
  await expect(clue).toBeEmpty();
});
