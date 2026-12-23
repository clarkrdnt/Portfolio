// Render the social preview from the actual homepage, including the disk shader.
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5184, hmr: false },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    channel: process.env.PW_CHANNEL || "chrome",
  });
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    reducedMotion: "reduce",
  });
  await page.goto(server.resolvedUrls.local[0] + "#home");
  await page.locator(".accretion.ready").waitFor({ timeout: 10000 });
  await page.evaluate(() => {
    const paragraph = document.querySelector(".intro p");
    const name = paragraph.querySelector("strong");
    paragraph.replaceChildren(name, "Software Development & QA");
  });
  await page.addStyleTag({
    content: `
      .dock, .actions, .orbit, .menu, #nav, .resume { display: none !important }
      #home { height: 630px; min-height: 0; }
      .intro { padding: 36px 0 0 }
      .intro h1 { font-size: 56px; line-height: 1.08; margin-bottom: 38px }
      .availability { font-size: 20px; margin-bottom: 22px }
      .intro p { color: #bad2ff; font-size: 22px; line-height: 1.45 }
      .intro strong { display: block; font-size: 26px }
      .brand { font-size: 31px }
      .bar { height: 128px }
      .space:after { background: linear-gradient(90deg,#01030ac4 0%,#01030a94 38%,transparent 65%) }
    `,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "public/share.jpg", quality: 93 });
} finally {
  await browser?.close();
  await server.close();
}
