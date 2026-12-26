import { defineConfig } from "vite";
import { devChat } from "./api/dev.ts";

const pages = new URL("https://clarkrdnt.github.io/Portfolio/");

export default defineConfig(({ mode }) => {
  const onPages = mode === "pages";
  const host =
    process.env.SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    (process.env.NETLIFY && process.env.URL);
  const site = onPages
    ? pages
    : host
      ? new URL("/", /^https?:/.test(host) ? host : "https://" + host)
      : null;
  return {
    base: onPages ? pages.pathname : "/",
    plugins: [
      devChat(),
      {
        name: "portfolio-origin",
        transformIndexHtml() {
          const image = site ? new URL("share.jpg", site).href : "/share.jpg";
          const metadata = [
            { tag: "meta", attrs: { property: "og:image", content: image } },
            { tag: "meta", attrs: { name: "twitter:image", content: image } },
          ];
          if (!site) return metadata;
          return [
            ...metadata,
            { tag: "link", attrs: { rel: "canonical", href: site.href } },
            {
              tag: "meta",
              attrs: { property: "og:url", content: site.href },
            },
          ];
        },
      },
    ],
  };
});
