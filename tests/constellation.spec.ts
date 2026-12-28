import { test, expect } from "@playwright/test";

for (const [width, height, key] of [
  [320, 568, ".-"],
  [568, 320, "A"],
  [1440, 900, "A"],
] as const) {
  test("two gates and every galaxy at " + width + "px", async ({ browser }) => {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 800,
      hasTouch: width < 800,
      reducedMotion: "reduce",
    });
    try {
      let chimes = 0;
      page.on("request", (r) => {
        if (r.url().endsWith("/star-unlock.mp3")) chimes++;
      });
      const letter =
        "Dear reader,\n\n" +
        "The stars came out. ".repeat(95) +
        "\n\nUntil next time.";
      await page.route("**/api/music", (r) => r.fulfill({ status: 503 }));
      await page.route("**/api/orbit", (r) => {
        const body = r.request().postDataJSON();
        if (!body.key)
          return r.fulfill({
            json: { admiration: "Somebody", hint: "Look up.", morse: ".-" },
          });
        if (body.code !== "test" || !["A", ".-"].includes(body.key))
          return r.fulfill({ status: 403 });
        return r.fulfill({ json: { letter } });
      });
      if (width === 568)
        await page.route("**/starfields-*.js", (route) => route.abort());
      await page.goto("http://127.0.0.1:5175/#home");
      const d = page.locator("dialog.encounter"),
        surface = page.locator(".orbit-surface");
      await expect(surface).toBeVisible();
      for (let i = 0; i < 5; i++) await surface.press("Enter");
      await expect(d).toBeVisible();
      const first = d.locator(".exchange input");
      await first.fill("test");
      await first.press("Enter");
      await d.getByText("Admiration", { exact: true }).click();
      const disk = d.locator(".accretion");
      await expect(disk).toHaveCSS("filter", "none");
      await d.locator(".hint").click();
      await expect(disk).toHaveCSS("filter", /sepia/);
      await expect(d.locator(".morse")).toHaveText(".-");
      await d
        .locator(width === 320 ? ".morse" : ".sun-key")
        .click({ timeout: 2000 });
      const input = d.getByLabel("Second passcode");
      await input.fill("X");
      await input.press("Enter");
      await expect(d.getByRole("alert")).toContainText("Try");
      await expect(d.locator(".universe")).toBeHidden();
      expect(chimes).toBe(0);
      await input.fill(key);
      await input.press("Enter");
      const galaxies = d.locator(".island"),
        note = d.locator(".starlight");
      await expect.poll(() => chimes).toBe(1);
      await expect(galaxies).toHaveCount(11);
      await expect(galaxies.first()).toBeVisible();
      if (width === 568) {
        await expect(galaxies.locator("canvas")).toHaveCount(0);
      } else {
        await expect(galaxies.locator("canvas")).toHaveCount(11);
        const unique = await galaxies
          .locator("canvas")
          .evaluateAll(
            (nodes) =>
              new Set(nodes.map((n) => (n as HTMLCanvasElement).toDataURL()))
                .size,
          );
        expect(unique).toBe(11);
      }
      if (width === 320) {
        await page.route("**/heart-nebula.jpg", (route) => route.abort());
        await page.route("**/sunbreak.mp3", (route) => route.abort());
      }
      const mail = d.getByRole("button", { name: "Open letter" });
      await galaxies.first().click();
      await expect(mail).toBeFocused();
      await expect(
        d.getByRole("button", { name: "Back to galaxies" }),
      ).toBeVisible();
      expect((await mail.boundingBox())!.y).toBeGreaterThanOrEqual(60);
      await expect(mail).toHaveAccessibleDescription(
        "The universe has a message for you",
      );
      const mailBox = (await mail.boundingBox())!;
      expect(mailBox.height).toBeGreaterThan(130);
      await expect(note.locator("div")).toBeEmpty();
      await page.keyboard.press("Escape");
      await expect(galaxies.first()).toBeFocused();
      for (const galaxy of await galaxies.all()) {
        await galaxy.click({ timeout: 2000 });
        await expect(note).toBeHidden();
        await mail.click();
        await expect(note).toBeVisible();
        expect(await note.locator("div").textContent()).toBe(letter);
        expect(await note.evaluate((n) => n.scrollTop)).toBe(0);
        await d.getByRole("button", { name: "Back to galaxies" }).click();
      }
      await galaxies.last().click();
      await mail.press("Enter");
      await d.getByRole("button", { name: "Read on" }).click();
      await expect
        .poll(() => note.evaluate((el) => el.scrollTop))
        .toBeGreaterThan(0);
      await note.evaluate((el) => (el.scrollTop = el.scrollHeight));
      await expect(
        d.getByRole("button", { name: "Back to top" }),
      ).toBeVisible();
      await expect(note).toHaveClass(/at-end/);
      await expect(note).not.toHaveClass(/forming/);
      await expect(note.getByRole("img", { name: "Clark" })).toBeVisible();
      await expect(note.locator(".shooting-star")).toHaveCSS(
        "animation-name",
        "none",
      );
      await expect(note.locator(".dust")).toBeHidden();
      await expect(note.locator(".ignite svg")).toHaveCSS(
        "animation-name",
        "none",
      );
      await expect(note.locator(".heart-light").first()).toHaveCSS(
        "animation-name",
        "none",
      );
      await expect(note.locator(".letter-heart path")).toBeVisible();
      await expect(note.locator(".heart-cloud")).toHaveCSS(
        "visibility",
        width === 320 ? "hidden" : "visible",
      );
      const heart = note.getByRole("button", { name: "Light the heart" });
      const imageBox = (await heart.locator("svg").boundingBox())!;
      if (width === 568)
        await expect(heart.locator("svg")).toBeInViewport({ ratio: 0.95 });
      const captionBox = (await note.locator("figcaption").boundingBox())!;
      expect(imageBox.y + imageBox.height).toBeLessThanOrEqual(
        captionBox.y + 1,
      );
      if (width < 800) await heart.getByText("Light the heart").tap();
      else await heart.press("Enter");
      await expect(heart).toHaveAttribute("aria-pressed", "true");
      await expect(note.locator(".letter-heart path")).toHaveCSS(
        "opacity",
        "1",
      );
      await heart.press("Space");
      await expect(heart).toHaveAttribute("aria-pressed", "false");
      await page.keyboard.press("Escape");
      await expect(note).toBeHidden();
      await page.keyboard.press("Escape");
      await expect(d).toBeVisible();
      await expect(d.locator(".morse")).toBeFocused();
      await d.getByText("Admiration", { exact: true }).click();
      await expect(disk).toHaveCSS("filter", "none");
      await page.keyboard.press("Escape");
      await expect(d).toBeHidden();
      await expect(note.locator("div")).toBeEmpty();
    } finally {
      await page.close();
    }
  });
}

test("galaxies keep turning while the letter stays readable, and can be paused", async ({
  page,
}) => {
  let photos = 0;
  page.on("response", (r) => {
    if (r.url().endsWith("/heart-nebula.jpg") && r.ok()) photos++;
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/api/music", (r) =>
    r.fulfill({ path: "public/sunbreak.mp3", contentType: "audio/mpeg" }),
  );
  await page.addInitScript(() => {
    const tracks: HTMLAudioElement[] = [];
    Object.assign(window, {
      tracks,
      Audio: class extends Audio {
        constructor() {
          super();
          tracks.push(this);
        }
      },
    });
  });
  const playing = () =>
    page.evaluate(() =>
      (window as Window & { tracks: HTMLAudioElement[] }).tracks
        .filter((t) => !t.paused)
        .map((t) => new URL(t.src).pathname.split("/").pop()),
    );
  await page.route("**/api/orbit", (r) =>
    r.fulfill({
      json: r.request().postDataJSON().key
        ? { letter: "Dear reader,\n\n" + "A long letter. ".repeat(170) }
        : { admiration: "A", hint: "Look up.", morse: ".-" },
    }),
  );
  await page.goto("/#home");
  const d = page.locator("dialog.encounter"),
    surface = page.locator(".orbit-surface");
  await expect(surface).toBeVisible();
  for (let i = 0; i < 5; i++) await surface.press("Enter");
  const field = d.locator(".exchange input");
  await field.fill("test");
  await field.press("Enter");
  await d.getByText("Admiration", { exact: true }).click();
  await expect.poll(playing).toEqual(["music"]);
  await d.locator(".hint").click();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const tracks = (window as Window & { tracks: HTMLAudioElement[] })
            .tracks;
          const old = tracks.find((t) => t.src.endsWith("/api/music"));
          const next = tracks.find((t) => t.src.endsWith("/sunbreak.mp3"));
          return (
            !!old &&
            !!next &&
            old.volume > 0 &&
            old.volume < 0.35 &&
            next.volume > 0 &&
            next.volume < 0.35
          );
        }),
      { intervals: [50], timeout: 1600 },
    )
    .toBe(true);
  await d.locator(".morse").click();
  const code = d.getByLabel("Second passcode");
  await code.fill("A");
  await code.press("Enter");
  const galaxy = d.locator(".island").first();
  await expect(galaxy).toBeVisible();
  expect(photos).toBe(0);
  await galaxy.click();
  const mail = d.getByRole("button", { name: "Open letter" });
  await expect(mail).toBeFocused();
  expect(photos).toBe(0);
  await expect.poll(playing).toEqual(["sunbreak.mp3"]);
  const hintTime = () =>
    page.evaluate(
      () =>
        (window as Window & { tracks: HTMLAudioElement[] }).tracks.find((t) =>
          t.src.endsWith("/sunbreak.mp3"),
        )!.currentTime,
    );
  const beforeOpen = await hintTime();
  await mail.click();
  expect(await hintTime()).toBeGreaterThanOrEqual(beforeOpen);
  await expect.poll(playing).toEqual(["sunbreak.mp3"]);
  const note = d.locator(".starlight");
  await expect(note).toBeVisible();
  await expect.poll(() => photos).toBe(1);
  const skip = d.getByRole("button", { name: "Show full letter" });
  await expect(skip).toBeVisible();
  const box = (await note.boundingBox())!;
  expect((await skip.boundingBox())!.y).toBeGreaterThanOrEqual(
    box.y + box.height,
  );
  const signature = note.getByRole("img", { name: "Clark" });
  await expect(signature).toBeHidden();
  const paper = note.locator("div");
  await expect(paper).toContainText("Dear");
  expect((await paper.textContent())!.length).toBeLessThan(200);
  await expect(paper).toHaveText("Dear reader,\n\nA long letter.");
  const cursor = () =>
    paper.evaluate((el) => Number(getComputedStyle(el, "::after").opacity));
  await expect
    .poll(cursor, { intervals: [35], timeout: 1500 })
    .toBeLessThan(0.1);
  await expect(paper).toContainText("A long letter. A");
  expect(await cursor()).toBe(1);
  await skip.click();
  await expect(skip).toBeHidden();
  expect((await paper.textContent())!.length).toBeGreaterThan(1000);
  const spinning = () =>
    galaxy
      .locator("canvas")
      .evaluate((el) =>
        el.getAnimations().some((a) => a.playState === "running"),
      );
  await expect.poll(spinning, { timeout: 1600 }).toBe(true);
  expect(await note.evaluate((el) => el.scrollTop)).toBe(0);
  await note.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(signature).toBeVisible();
  await expect(note.locator(".shooting-star")).toHaveCSS(
    "animation-name",
    "shoot-across",
  );
  await expect(signature.locator("path").first()).toHaveCSS(
    "animation-name",
    "write-name",
  );
  await expect(note.locator(".cloud-front")).toHaveCSS(
    "animation-name",
    "cloud-bloom",
  );
  await expect(note.locator(".dust")).toBeVisible();
  const pause = d.getByRole("button", { name: "Pause sky" });
  await pause.click();
  await expect.poll(spinning).toBe(false);
  await expect(note.locator(".shooting-star")).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(note.locator(".newborn")).toBeHidden();
  await expect(note.locator(".cloud-front")).toHaveCSS(
    "animation-name",
    "none",
  );
  await note.press("End");
  await expect(note).toHaveClass(/at-end/);
  await expect(note.locator(".heart-cloud")).toHaveCSS("opacity", "1");
  expect(
    (await note.locator(".letter-heart").boundingBox())!.height,
  ).toBeGreaterThan(50);
  await d.getByRole("button", { name: "Resume sky" }).click();
  await expect.poll(spinning).toBe(true);
  await expect(note).not.toHaveClass(/forming/);
  const stream = note.locator(".dust g").first();
  await expect(stream).toBeVisible();
  const position = () =>
    stream.evaluate((el) => getComputedStyle(el).transform);
  const initial = await position();
  await expect.poll(position).not.toBe(initial);
  const light = note.locator(".heart-light").first();
  await expect(note.locator(".ignite svg")).toHaveCSS(
    "animation-name",
    "heart-orbit",
  );
  await expect(light).toHaveCSS("animation-name", "nebula-glow");
  await pause.click();
  await expect(light).toHaveCSS("animation-play-state", "paused");
  await expect(stream).toHaveCSS("animation-play-state", "paused");
  await d.getByRole("button", { name: "Resume sky" }).click();
  await expect(note.locator(".shooting-star")).toHaveCSS(
    "animation-name",
    "none",
  );
  await d.getByRole("button", { name: "Back to galaxies" }).click();
  await expect(note).toBeHidden();
  await expect(paper).toBeEmpty();
  await expect(galaxy).toBeFocused();
  await expect.poll(playing).toEqual(["sunbreak.mp3"]);
  await d.locator(".bgm").click();
  // Keep the sign-off in view when pausing completes the text.
  await page.setViewportSize({ width: 1280, height: 2200 });
  await galaxy.click();
  await mail.click();
  await expect(note).toBeVisible();
  await pause.click();
  await expect(signature).toBeInViewport();
  await d.getByRole("button", { name: "Resume sky" }).click();
  await expect(note.locator(".shooting-star")).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect.poll(playing).toEqual([]);
  await d.getByRole("button", { name: "Back to galaxies" }).click();
  await expect.poll(playing).toEqual([]);
});
