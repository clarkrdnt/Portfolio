import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../api/chat.ts";
const env = {
  ORBIT_CODE: "sample",
  ORBIT_FACTS: JSON.stringify({ likes: "Test only." }),
  LIMIT: { limit: async () => ({ success: true }) },
  BURST: { limit: async () => ({ success: true }) },
};
function post(body, bindings = env, origin = "https://clarkrdnt.github.io") {
  const payload = JSON.stringify(body);
  return worker.fetch(
    new Request("https://example.org/api/orbit", {
      method: "POST",
      body: payload,
      headers: {
        origin,
        "content-type": "application/json",
        "content-length": String(payload.length),
      },
    }),
    bindings,
  );
}
test("only a valid code returns authorized facts without caching", async () => {
  const res = await post({ code: "sample" });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), { likes: "Test only." });
});
test("failed attempts never expose facts", async () => {
  for (const [r, status] of [
    [await post({ code: "wrong" }), 403],
    [await post({ code: "sample", extra: true }), 400],
    [await post({ code: "sample" }, env, "https://invalid.example"), 403],
    [await post({ code: "sample" }, { ...env, ORBIT_CODE: "" }), 503],
    [
      await post(
        { code: "sample" },
        { ...env, LIMIT: { limit: async () => ({ success: false }) } },
      ),
      429,
    ],
    [await post({ code: "a".repeat(600) }), 400],
  ]) {
    assert.equal(r.status, status);
    assert.equal(await r.text(), "");
  }
});

test("optional hint and Morse clue require a valid unlock", async () => {
  const facts = { admiration: "Someone", hint: "A quiet moment.", morse: ".-" };
  const settings = { ...env, ORBIT_FACTS: JSON.stringify(facts) };
  assert.deepEqual(
    await (await post({ code: "sample" }, settings)).json(),
    facts,
  );
  assert.equal(await (await post({ code: "bad" }, settings)).text(), "");
  assert.equal(
    (
      await post(
        { code: "sample" },
        { ...settings, ORBIT_FACTS: JSON.stringify({ ...facts, morse: "A" }) },
      )
    ).status,
    503,
  );
});

test("entry music works without a code, rejects other origins and respects limits", async () => {
  let reads = 0;
  const bindings = {
    ...env,
    ORBIT_AUDIO: {
      fetch: async () => {
        reads++;
        return new Response("sample audio");
      },
    },
  };
  const send = (
    origin,
    auth = bindings,
    path = "/api/music",
    range = "bytes=0-5",
  ) =>
    worker.fetch(
      new Request("https://example.org" + path, {
        headers: { Origin: origin, Range: range },
      }),
      auth,
    );
  const site = "https://clarkrdnt.github.io";
  assert.equal((await send("https://other.example")).status, 403);
  assert.equal((await send(site, bindings, "/ambient.m4a")).status, 403);
  assert.equal(
    (
      await send(site, {
        ...bindings,
        LIMIT: { limit: async () => ({ success: false }) },
      })
    ).status,
    429,
  );
  assert.equal(reads, 0);
  const response = await send(site);
  assert.equal(response.status, 206);
  assert.equal(response.headers.get("content-type"), "audio/mp4");
  assert.equal(await response.text(), "sample");
  assert.equal(
    (await send(site, bindings, "/api/music", "bytes=500-")).status,
    416,
  );
});

test("personal topics stay behind the code", async () => {
  const facts = { birthday: "Sample date", nicknames: "Sample names" };
  const settings = { ...env, ORBIT_FACTS: JSON.stringify(facts) };
  assert.equal(await (await post({ code: "wrong" }, settings)).text(), "");
  assert.deepEqual(
    await (await post({ code: "sample" }, settings)).json(),
    facts,
  );
});

test("the second gate requires both codes and keeps the letter out of ordinary replies", async () => {
  const config = {
    ...env,
    ORBIT_FACTS: JSON.stringify({ admiration: "A", hint: "B", morse: ".-" }),
    ORBIT_LETTER: JSON.stringify({
      initial: "A",
      letter: "Test letter",
      postscript: "Private ending",
    }),
  };
  const mismatch = {
    ...config,
    ORBIT_LETTER: JSON.stringify({ initial: "B", letter: "Test letter" }),
  };
  assert.equal(
    (await post({ code: "sample", key: ".-" }, mismatch)).status,
    503,
  );
  const oversized = {
    ...config,
    ORBIT_LETTER: JSON.stringify({
      initial: "A",
      letter: "Test letter",
      postscript: "x".repeat(361),
    }),
  };
  assert.equal(
    (await post({ code: "sample", key: "A" }, oversized)).status,
    503,
  );
  for (const key of ["A", ".-"])
    assert.deepEqual(
      await (await post({ code: "sample", key }, config)).json(),
      { letter: "Test letter", postscript: "Private ending" },
    );
  for (const body of [
    { code: "sample" },
    { code: "wrong", key: "A" },
    { code: "sample", key: "X" },
    { key: ".-" },
  ])
    assert.ok(
      !/Test letter|Private ending/.test(
        await (await post(body, config)).text(),
      ),
    );
});
