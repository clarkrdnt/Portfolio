// Validate the actual static files that will be uploaded, including GitHub's
// case-sensitive paths and gallery URLs stored outside standard src attributes.
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

const site = "https://clarkrdnt.github.io/Portfolio/";
const base = new URL(site).pathname;
const files = new Set(
  readdirSync("dist", { recursive: true }).map((f) => f.replaceAll("\\", "/")),
);
const html = readFileSync("dist/index.html", "utf8");
const errors = new Set();
function check(path) {
  if (!path.startsWith("/")) return;
  if (!path.startsWith(base) || !files.has(path.slice(base.length)))
    errors.add(path);
}
for (const [, path] of html.matchAll(/(?:href|src|poster)="(\/[^"]+)"/g))
  check(path);
for (const [, paths] of html.matchAll(/srcset="([^"]+)"/g)) {
  for (const src of paths.split(",")) check(src.trim().split(/\s/)[0]);
}
for (const file of files) {
  if (!file.endsWith(".css")) continue;
  const css = readFileSync("dist/" + file, "utf8");
  for (const [, url] of css.matchAll(/url\(["']?(\/[^)"']+)/g)) check(url);
}
assert.deepEqual(
  [...errors],
  [],
  "Missing or unprefixed assets in Pages build",
);
for (const tag of [
  'rel="canonical" href="' + site + '"',
  'property="og:url" content="' + site + '"',
  'property="og:image" content="' + site + 'share.jpg"',
  'name="twitter:image" content="' + site + 'share.jpg"',
])
  assert.ok(html.includes(tag), "Missing production tag: " + tag);
for (const file of [
  "share.jpg",
  "merger.m4a",
  "Clark-Ardiente-Resume.pdf",
  "Clark-Ardiente-QA.pdf",
])
  assert.ok(files.has(file), "Missing file: " + file);
console.log("Verified Pages assets and sharing tags for " + site);
