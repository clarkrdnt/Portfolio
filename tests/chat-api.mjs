import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { respond } from "../api/chat.ts";
import { keywords } from "../src/topics.ts";
import { lookup } from "../src/answers.ts";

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
  } = {}) {
    const raw = JSON.stringify(body);
    const req = new Request("https://worker.example/api/chat", {
      method: "POST",
      headers: {
        Origin: site,
        "Content-Type": "application/json",
        "Content-Length": String(raw.length),
      },
      body: raw,
    });
    req.cf = { country };
    return worker.fetch(req, { LIMIT, BURST, GEMINI_API_KEY: "test" });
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
  assert.equal((await request({ BURST: deny })).status, 429);
  assert.deepEqual(await (await request({ country: "GB" })).json(), {
    topics: [],
  });
  assert.equal(api.mock.callCount(), 0);
  const accepted = await request();
  assert.equal(accepted.headers.get("Access-Control-Allow-Origin"), origin);
  assert.equal(accepted.headers.get("Cache-Control"), "no-store");
  assert.equal(api.mock.callCount(), 1);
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
