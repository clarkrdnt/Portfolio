import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { unlock, musicResponse } from "./orbit.ts";
import { loadEnv, type Plugin } from "vite";
import { respond } from "./chat.ts";
export function devChat(): Plugin {
  let start = 0,
    count = 0;
  return {
    name: "portfolio-local-chat",
    configureServer(server) {
      server.middlewares.use("/api/music", async (req, res) => {
        if (
          req.method !== "GET" ||
          req.url !== "/" ||
          (req.headers.origin &&
            req.headers.origin !== "http://" + req.headers.host)
        ) {
          res.writeHead(403).end();
          return;
        }
        const file = await readFile(
          resolve(server.config.root, "../.portfolio-orbit/ambient.m4a"),
        ).catch(() => null);
        if (!file) {
          res.writeHead(503).end();
          return;
        }
        const response = musicResponse(file, req.headers.range ?? null, {});
        res
          .writeHead(response.status, Object.fromEntries(response.headers))
          .end(Buffer.from(await response.arrayBuffer()));
      });
      for (const path of ["/api/chat", "/api/orbit"])
        server.middlewares.use(path, async (req, res) => {
          const origin = req.headers.origin;
          if (
            req.method !== "POST" ||
            !origin ||
            !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
            new URL(origin).host !== req.headers.host ||
            req.headers["content-type"] !== "application/json" ||
            Number(req.headers["content-length"] ?? Infinity) > 512
          ) {
            res.writeHead(403).end();
            return;
          }
          if (Date.now() - start > 60000) {
            start = Date.now();
            count = 0;
          }
          if (++count > 8) {
            res.writeHead(429).end();
            return;
          }
          try {
            let raw = "";
            for await (const chunk of req) raw += chunk;
            const key = loadEnv(
              server.config.mode,
              server.config.root,
              "GEMINI_API_KEY",
            ).GEMINI_API_KEY;
            const answer =
              path === "/api/orbit"
                ? unlock(
                    JSON.parse(raw),
                    loadEnv(server.config.mode, server.config.root, "ORBIT_"),
                    {},
                  )
                : await respond(JSON.parse(raw), key);
            res
              .writeHead(answer.status, {
                "Content-Type": "application/json",
                "Cache-Control": "no-store",
              })
              .end(await answer.text());
          } catch {
            res.writeHead(400).end();
          }
        });
    },
  };
}
