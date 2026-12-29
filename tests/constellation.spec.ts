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
        return r.fulfill({ json: { letter, postscript: "A quiet thought." } });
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
      await input.fill(key.toLowerCase());
      await expect(input).toHaveValue("A");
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
      await expect(mail.locator(".recipient")).toHaveCount(0);
      await expect(mail.locator(".mail-insert .ink-lines")).toHaveCount(1);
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
      const bouquet = note.getByRole("button", { name: "Scatter petals" });
      expect(
        (await bouquet.locator("svg").boundingBox())!.height,
      ).toBeGreaterThan(54);
      await bouquet.click();
      await expect(d.locator(".paper-fx")).toHaveCount(0);
      const reader = d.getByRole("button", { name: "Reading mode" });
      await reader.click();
      await expect(bouquet).toBeHidden();
      await expect(note.locator(".plain-ending")).toHaveCSS("display", "block");
      await expect(note.locator("div")).toHaveText(letter);
      await reader.click();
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
      await expect(note).toHaveCSS("animation-name", "none");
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
      await expect(note.locator(".flower-head")).toHaveCSS(
        "animation-name",
        "none",
      );
      const hint = note.locator(".flower-hint");
      const label = (await hint.boundingBox())!;
      const flower = (await note.locator(".wish svg").boundingBox())!;
      expect(label.y - flower.y - flower.height).toBeGreaterThanOrEqual(4);
      expect(label.x + label.width).toBeLessThan(
        (await note.locator(".sign-off > svg").boundingBox())!.x,
      );
      await hint.click();
      await expect(note.locator(".initial-stars")).toHaveCSS("opacity", "1");
      await expect(note.locator("#star-letter")).toHaveText("A");
      await expect(note.locator(".postscript")).toHaveText("A quiet thought.");
      await expect(note.locator(".postscript")).toBeInViewport();
      await page.keyboard.press("Escape");
      await expect(d.locator(".recipient")).toHaveCount(0);
      await expect(d.locator("#star-letter")).toBeEmpty();
      await expect(note.locator(".postscript")).toBeEmpty();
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
  test.setTimeout(60000);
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
  // Inspect the real CSS transition at the sentence boundary. Seeking to its
  // end avoids depending on a rendered frame in the final 160 ms of rest.
  const fade = await paper.evaluate(
    (el) =>
      new Promise<{ delay: number; duration: number; opacity: string }>(
        (resolve, reject) => {
          const observe = new MutationObserver(() => {
            if (!el.classList.contains("sentence-rest")) return;
            observe.disconnect();
            const transition = el
              .getAnimations({ subtree: true })
              .find(
                (animation) =>
                  animation instanceof CSSTransition &&
                  animation.transitionProperty === "opacity" &&
                  (animation.effect as KeyframeEffect).pseudoElement ===
                    "::after",
              );
            if (!transition || !transition.effect) {
              reject(
                new Error(
                  "No cursor opacity transition at the sentence boundary",
                ),
              );
              return;
            }
            const { delay, duration } = transition.effect.getComputedTiming();
            transition.finish();
            resolve({
              delay,
              duration: Number(duration),
              opacity: getComputedStyle(el, "::after").opacity,
            });
          });
          observe.observe(el, { attributes: true, attributeFilter: ["class"] });
        },
      ),
  );
  expect(fade).toEqual({ delay: 450, duration: 340, opacity: "0" });
  await note.getByRole("button", { name: "Scatter petals" }).click();
  await expect(d.locator(".petal").first()).toBeVisible();
  expect((await paper.textContent())!.length).toBeLessThan(200);
  await expect(paper).toContainText("A long letter. A");
  expect(
    await paper.evaluate((el) =>
      Number(getComputedStyle(el, "::after").opacity),
    ),
  ).toBe(1);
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
  const bloom = note.locator(".flower-head");
  const positionOfFlower = () =>
    bloom.evaluate((el) => getComputedStyle(el).transform);
  const beforeBloom = await positionOfFlower();
  await expect.poll(positionOfFlower).not.toBe(beforeBloom);
  const pause = d.getByRole("button", { name: "Pause sky" });
  await pause.click();
  await expect.poll(spinning).toBe(false);
  await expect(note.locator(".flower-head")).toHaveCSS(
    "animation-play-state",
    "paused",
  );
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

test("letter sky stays continuous through the quiet paragraph, reading mode, rotation and replay", async ({
  page,
}) => {
  test.setTimeout(45000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const sample =
    "Dear reader,\n\nA breeze\n\nA still afternoon\n\n" +
    "We watched the clouds pass by. ".repeat(52) +
    "\n\nUntil next time.";
  await page.route("**/api/music", (route) => route.abort());
  await page.route("**/api/orbit", (route) =>
    route.fulfill({
      json: route.request().postDataJSON().key
        ? { letter: sample }
        : { admiration: "A", hint: "Look up.", morse: ".-" },
    }),
  );
  await page.goto("/#home");
  const d = page.locator(".encounter");
  for (let i = 0; i < 5; i++)
    await page.locator(".orbit-surface").press("Enter");
  const first = d.locator(".exchange input");
  await first.fill("test");
  await first.press("Enter");
  await d.getByText("Admiration", { exact: true }).click();
  await d.locator(".hint").click();
  await d.locator(".morse").click();
  const code = d.getByLabel("Second passcode");
  await code.fill("A");
  await code.press("Enter");
  const galaxy = d.locator(".island").first();
  // Pausing during the burst should reveal the choices without replaying it.
  await expect
    .poll(() => galaxy.evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeGreaterThan(0);
  await d.getByRole("button", { name: "Pause sky" }).click();
  await expect(d.locator(".universe p")).toHaveCSS("opacity", "1");
  await expect(d.locator(".island").last()).toHaveCSS("opacity", "1");
  await d.getByRole("button", { name: "Resume sky" }).click();
  await expect(galaxy).toHaveCSS("opacity", "1");
  await galaxy.click();
  await d.getByRole("button", { name: "Open letter" }).click();
  const sky = d.locator(".universe"),
    note = d.locator(".starlight"),
    canvas = galaxy.locator("canvas");
  const rotation = () => canvas.evaluate((c) => getComputedStyle(c).rotate);
  await expect(note.locator("div")).toContainText("still afternoon", {
    timeout: 11000,
  });
  const start = await rotation();
  await expect.poll(rotation, { timeout: 1700 }).not.toBe(start);
  await expect(sky).toHaveCSS("opacity", "1");
  await d.locator(".show-letter").click();
  await expect(note.locator("div")).toHaveText(sample);
  const toggle = d.getByRole("button", { name: "Reading mode" });
  await note.evaluate((n) => (n.scrollTop = n.clientHeight));
  await toggle.click();
  await expect(sky).toBeVisible();
  await expect(note.locator(".press-flower")).toBeHidden();
  await toggle.click();
  for (const [width, height] of [
    [844, 390],
    [320, 568],
    [568, 320],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(note).toBeInViewport({ ratio: 0.99 });
    expect(
      await note.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    expect(
      await sky.evaluate(
        (el) => el.clientWidth >= innerWidth && el.clientHeight >= innerHeight,
      ),
    ).toBe(true);
    await expect(d.locator(".letter-controls")).toBeInViewport({ ratio: 0.99 });
  }
  await d.locator(".pause-sky").click();
  await note.locator(".wish").click();
  await expect(note.locator(".ignite")).toHaveAttribute("aria-pressed", "true");
  const paused = await rotation();
  await page.waitForTimeout(180);
  expect(await rotation()).toBe(paused);
  await d.locator(".pause-sky").click();
  await expect(note.locator(".postscript")).toHaveCSS("animation-name", "none");
  await expect.poll(rotation).not.toBe(paused);
  await page.keyboard.press("Escape");
  await expect(galaxy).toBeFocused();
  await galaxy.click();
  await d.locator(".star-mail").click();
  await expect(note.locator("div")).toBeEmpty();
  await page.keyboard.press("Escape");
  await expect(galaxy).toBeFocused();
  await expect(d.locator(".paper-fx")).toHaveCount(0);
});
