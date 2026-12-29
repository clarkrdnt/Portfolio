import { test, expect } from "@playwright/test";

test("the project overview offers each project and links its own evidence", async ({
  page,
}) => {
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.getByRole("dialog", { name: "???", exact: true });
  for (const [project, id] of [
    ["SynithAI", "synith"],
    ["SafeDegrees", "safe"],
    ["AeroDrop", "aero"],
  ]) {
    await chat.getByRole("button", { name: /What has Clark built/ }).click();
    const log = chat.getByRole("log");
    await expect(log.getByRole("link", { name: /GitHub/ })).toHaveCount(0);
    await chat.getByRole("button", { name: new RegExp(project) }).click();
    const source = await page
      .locator("#" + id + " .case-proof")
      .getAttribute("href");
    const link = log.getByRole("link", { name: /GitHub/ });
    await expect(link).toHaveAttribute("href", source!);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
    await expect(
      log.getByRole("button", { name: project + " case study" }),
    ).toBeVisible();
    await expect(
      log.getByRole("button", { name: "Watch video" }),
    ).toBeVisible();
    await chat.getByRole("button", { name: "Clear chat" }).click();
  }
});

test("AeroDrop evidence appears when the spoken answer is complete", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/#home");
  await page.getByRole("button", { name: /Ask Clark/ }).click();
  const chat = page.getByRole("dialog", { name: "???", exact: true });
  await chat.getByRole("button", { name: /What has Clark built/ }).click();
  await chat.getByRole("button", { name: /contribute to AeroDrop/ }).click();
  await chat.getByRole("button", { name: "Voice off" }).click();
  await chat
    .getByRole("button", { name: /What did the AeroDrop team test/ })
    .click();
  const log = chat.getByRole("log");
  const proofs = log.getByRole("link", { name: /CASE-025/ });
  await expect(log).toContainText("contributed to AeroDrop");
  await expect(proofs).toHaveCount(1);
  await chat.getByRole("button", { name: "Show full answer" }).click();
  await expect(proofs).toHaveCount(2);
  await proofs.last().scrollIntoViewIfNeeded();
  await expect(proofs.last()).toBeInViewport({ ratio: 1 });
});
