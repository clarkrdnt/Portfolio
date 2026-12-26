import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { respond } from "../api/chat.ts";
import { keywords } from "../src/topics.ts";
import { lookup } from "../src/answers.ts";
import { DatabaseSync } from "node:sqlite";
import { reserve, dayKey } from "../api/budget.ts";

test("one ledger enforces separate daily caps, blocks replay and resets at Pacific midnight", () => {
  const db = new DatabaseSync(":memory:");
  const sql = { exec: (query, ...params) => db.prepare(query).all(...params) };
  const now = new Date("2026-07-04T06:59:59Z");
  const next = new Date("2026-07-04T07:00:00Z");
  assert.notEqual(dayKey(now), dayKey(next));
  assert.equal(dayKey(new Date("2026-01-04T07:59:59Z")), "2026-01-03");
  for (const [kind, max] of [
    ["chat", 100],
    ["voice", 20],
  ]) {
    for (let i = 0; i < max; i++)
      assert.equal(reserve(sql, kind, kind + i, now), 200);
    assert.equal(reserve(sql, kind, kind + "extra", now), 429);
    assert.equal(reserve(sql, kind, kind + "0", next), 403);
    assert.equal(reserve(sql, kind, kind + "next", next), 200);
  }
  db.close();
});

test("the Worker rejects untrusted origins, unexpected inputs and excess requests before calling Gemini", async (t) => {
  const api = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 429 }),
  );
  const allow = { limit: async () => ({ success: true }) };
  const deny = { limit: async () => ({ success: false }) };
  const origin = "https://clarkrdnt.github.io";
  function request({
    site = origin,
    country = "PH",
    body = { ids: [0] },
    LIMIT = allow,
    BURST = allow,
    token = "",
  } = {}) {
    const raw = JSON.stringify(body);
    const req = new Request("https://worker.example/api/chat", {
      method: "POST",
      headers: {
        Origin: site,
        "X-Turnstile-Token": token,
        "Content-Type": "application/json",
        "Content-Length": String(raw.length),
      },
      body: raw,
    });
    req.cf = { country };
    return worker.fetch(req, {
      LIMIT,
      BURST,
      GEMINI_API_KEY: "test",
      TURNSTILE_SECRET: "fixture",
    });
  }
  const blocked = await request({ site: "https://example.org" });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.headers.has("Access-Control-Allow-Origin"), false);
  assert.equal(
    (await request({ body: { ids: [1], prompt: "not accepted" } })).status,
    400,
  );
  assert.equal(
    (await request({ body: { ids: Array(600).fill(0) } })).status,
    400,
  );
  assert.equal((await request({ LIMIT: deny })).status, 429);
  assert.equal((await request({ BURST: deny, token: "fixture" })).status, 429);
  assert.deepEqual(await (await request({ country: "GB" })).json(), {
    topics: [],
  });
  assert.equal(api.mock.callCount(), 0);
  const missingToken = await request({ BURST: deny });
  assert.equal(missingToken.headers.get("Access-Control-Allow-Origin"), origin);
  assert.equal(missingToken.headers.get("Cache-Control"), "no-store");
  assert.equal(missingToken.status, 403);
  assert.equal(api.mock.callCount(), 0);
});

test("only a matching verification and an available global slot can reach Google", async (t) => {
  const allow = { limit: async () => ({ success: true }) };
  const hostname = "clarkrdnt.github.io";
  let action = "chat",
    domain = hostname,
    success = true,
    slot = 200;
  const reserved = [],
    google = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
      assert.equal(options.body.get("secret"), "fixture");
      assert.equal(options.body.get("response"), "test-token");
      return Response.json({ success, action, hostname: domain });
    }
    google.push(JSON.parse(options.body).model);
    return Response.json({ steps: [] });
  });
  const DAILY = {
    idFromName: (name) => name,
    get: (name) => ({
      fetch: async (url, init) => {
        assert.equal(name, "portfolio");
        assert.equal(init.headers["X-Digest"].length, 44);
        reserved.push(new URL(url).pathname);
        if (!slot) throw new Error("ledger unavailable");
        return new Response(null, { status: slot });
      },
    }),
  };
  async function post(data = { ids: [0] }) {
    const body = JSON.stringify(data);
    const req = new Request("https://worker.example/api/chat", {
      method: "POST",
      body,
      headers: {
        Origin: "https://" + hostname,
        "Content-Type": "application/json",
        "Content-Length": String(body.length),
        "X-Turnstile-Token": "test-token",
      },
    });
    req.cf = { country: "PH" };
    return (
      await worker.fetch(req, {
        DAILY,
        LIMIT: allow,
        BURST: allow,
        TURNSTILE_SECRET: "fixture",
        GEMINI_API_KEY: "fixture",
      })
    ).status;
  }
  assert.equal(await post({ speak: ["contact"] }), 400);
  assert.equal(await post({ speak: ["welcome"], ids: [0] }), 400);
  assert.equal(await post({ speak: ["welcome"] }), 403);
  domain = "example.org";
  assert.equal(await post(), 403);
  domain = hostname;
  success = false;
  assert.equal(await post(), 403);
  assert.deepEqual(reserved, []);
  success = true;
  for (const code of [429, 403, 0]) {
    slot = code;
    assert.equal(await post(), code || 503);
  }
  assert.deepEqual(google, []);
  slot = 200;
  assert.equal(await post(), 200);
  action = "voice";
  assert.equal(await post({ speak: ["welcome"] }), 200);
  assert.deepEqual(reserved.slice(-2), ["/chat", "/voice"]);
  assert.equal(google.length, 2);
  assert.match(google[1], /tts/);
});

test("routing is limited to approved words and topics", async (t) => {
  const ids = keywords(
    "What projects did Clark build? SamplePerson@example.com",
  );
  const call = t.mock.method(globalThis, "fetch", async (_, options) => {
    const payload = JSON.parse(options.body);
    assert.equal(payload.store, false);
    assert.equal(payload.model, "gemini-3.5-flash-lite");
    const format = payload.response_format;
    assert.equal(format.mime_type, "application/json");
    assert.ok(format.schema.properties.topics.items.enum.includes("tests"));
    assert.doesNotMatch(payload.input, /SamplePerson|example.com|Clark/i);
    return Response.json({
      steps: [
        {
          type: "model_output",
          content: [
            {
              type: "text",
              text: JSON.stringify({ topics: ["projects", "invalid", "safe"] }),
            },
          ],
        },
      ],
    });
  });
  assert.deepEqual(await (await respond({ ids }, "local-test")).json(), {
    topics: ["projects", "safe"],
  });
  assert.equal((await respond({ ids: [-1] }, "local-test")).status, 400);
  assert.equal(
    (await respond({ ids, previous: "untrusted text" }, "local-test")).status,
    400,
  );
  assert.equal(call.mock.callCount(), 1);
});
test("Gemini can return one exact AeroDrop test ID after a thinking step", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      status: "completed",
      steps: [
        { type: "thought" },
        {
          type: "model_output",
          content: [{ type: "text", text: '{"topics":["tests"]}' }],
        },
      ],
    }),
  );
  const result = await respond(
    { ids: keywords("How did Clark test AeroDrop?") },
    "test",
  );
  assert.deepEqual(await result.json(), { topics: ["tests"] });
});
test("TTS accepts fixed project cards only and uses Kore", async (t) => {
  const call = t.mock.method(globalThis, "fetch", async (_, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.generation_config.speech_config[0].voice, "Kore");
    assert.equal(body.store, false);
    assert.doesNotMatch(JSON.stringify(body.input), /Clark|@/);
    return Response.json({
      steps: [
        { type: "model_output", content: [{ type: "audio", data: "d2F2" }] },
      ],
    });
  });
  for (const id of ["contact", "education", "private", "arbitrary message"])
    assert.equal(
      (await (await respond({ speak: [id] }, "test")).json()).audio,
      null,
    );
  assert.equal(
    (await (await respond({ speak: ["aero"] }, "test")).json()).audio,
    "d2F2",
  );
  assert.equal(call.mock.callCount(), 1);
});
test("Kore diagnostics expose only the provider status, never credentials or content", async (t) => {
  const messages = [];
  t.mock.method(console, "info", (...args) => messages.push(args));
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "private details" }, { status: 429 }),
  );
  const res = await respond({ speak: ["tests"] }, "private key");
  assert.deepEqual(await res.json(), { audio: null, status: 429 });
  assert.deepEqual(messages, [["portfolio-voice 429"]]);
});

test("missing key and exhausted quota leave the local matcher available", async (t) => {
  const call = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 429 }),
  );
  const ids = keywords("latest projects");
  for (const key of [undefined, "test"])
    assert.deepEqual((await (await respond({ ids }, key)).json()).topics, []);
  assert.equal(call.mock.callCount(), 1);
  assert.equal(lookup("latest projects"), "projects");
  assert.equal(lookup("how did he test AeroDrop"), "tests");
  assert.equal(lookup("his role there?", "tests"), "aero");
  assert.equal(lookup("private address"), "unknown");
});
