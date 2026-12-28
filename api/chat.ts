import { musicResponse, unlock, type OrbitSettings } from "./orbit.ts";
import { vocabulary } from "../src/topics.ts";
export { DailyBudget } from "./budget.ts";
import { answers, narrated, welcome, type Topic } from "../src/answers.ts";
const topics = Object.keys(answers);
const prompt = `Match a professional portfolio question to one answer card. Use two only for two distinct requests. Return the ID before the colon, never the description. Use the previous topic only for follow-ups.
intro: professional profile
skills: programming languages and tools
projects: overview of what he built
aero: AeroDrop campus drone ordering, Flutter and personal role
tests: AeroDrop testing, unit and integration test counts
qa: general software testing approach, bug investigation and Playwright QA report
safe: SafeDegrees hardware, sensors and IoT
synith: SynithAI music, payments and AI
education: university degree, graduation and honors
training: courses, certifications and assessments
ojt: internships, location and availability
contact: contact details
resume: résumé download
approach: work style and debugging
goals: learning goals
languages: spoken languages
unknown: unrelated questions or missing evidence`;
function validSpeech(ids: unknown): ids is string[] {
  return (
    Array.isArray(ids) &&
    ids.length > 0 &&
    ids.length <= 2 &&
    ids.every(
      (id) =>
        typeof id === "string" && (id === "welcome" || narrated.includes(id)),
    )
  );
}
// Only approved project descriptions can reach speech synthesis.
async function narrate(ids: unknown, key: string) {
  if (!validSpeech(ids)) return Response.json({ audio: null });
  const text = ids
    .map((id) =>
      id === "welcome"
        ? welcome
        : answers[id as Topic][0]
            .replace(/^Clark\b/, "He")
            .replaceAll("Clark", "he"),
    )
    .join(" ");
  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          model: "gemini-3.8-flash-lite-tts",
          store: false,
          input: [
            {
              type: "user_input",
              content: [
                {
                  type: "text",
                  text,
                  annotations: [
                    {
                      type: "speech_metadata",
                      style:
                        "Speak in a lower register with calm authority, a measured pace, precise consonants and a subtle, otherworldly warmth. Keep the delivery conversational.",
                    },
                  ],
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: { speech_config: [{ voice: "Kore" }] },
        }),
      },
    );
    if (!r.ok) {
      console.info("portfolio-voice " + r.status);
      return Response.json({ audio: null, status: r.status });
    }
    const result = await r.json();
    for (const step of result.steps ?? []) {
      if (step.type !== "model_output") continue;
      for (const part of step.content ?? []) {
        if (
          part.type === "audio" &&
          typeof part.data === "string" &&
          part.data
        ) {
          console.info("portfolio-voice ok");
          return Response.json({ audio: part.data });
        }
      }
    }
  } catch {
    console.info("portfolio-voice error");
    return Response.json({ audio: null });
  }
  console.info("portfolio-voice empty");
  return Response.json({ audio: null });
}
function validChat(
  data: unknown,
): data is { ids: number[]; previous?: string } {
  const { ids, previous } = (data ?? {}) as {
    ids?: number[];
    previous?: string;
  };
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 28 ||
    ids.some((n) => !Number.isInteger(n) || !vocabulary[n]) ||
    (previous !== undefined && !topics.includes(previous))
  )
    return false;
  return true;
}
export async function respond(data: unknown, key: string | undefined) {
  if (!key) return Response.json({ topics: [] });
  if (data && typeof data === "object" && "speak" in data)
    return narrate(data.speak, key);
  if (!validChat(data)) return new Response(null, { status: 400 });
  const { ids, previous } = data;
  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal: AbortSignal.timeout(6500),
        body: JSON.stringify({
          model: "gemini-3.5-flash-lite",
          store: false,
          input:
            prompt +
            "\nPrior: " +
            (previous || "none") +
            "\nKeywords: " +
            ids.map((i) => vocabulary[i]).join(" "),
          generation_config: { max_output_tokens: 256 },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                topics: {
                  type: "array",
                  items: { type: "string", enum: topics },
                  minItems: 1,
                  maxItems: 2,
                },
              },
              required: ["topics"],
            },
          },
        }),
      },
    );
    if (!r.ok) return Response.json({ topics: [], status: r.status });
    const output = (await r.json()).steps?.at(-1)?.content?.at(-1)?.text;
    const idsFromModel: unknown =
      typeof output === "string" ? JSON.parse(output)?.topics : null;
    const selected = Array.isArray(idsFromModel)
      ? idsFromModel.filter((id) => topics.includes(id)).slice(0, 2)
      : [];
    return Response.json({ topics: [...new Set(selected)] });
  } catch {
    return Response.json({ topics: [] });
  }
}
export default {
  async fetch(
    request: Request,
    env: OrbitSettings & {
      ORBIT_AUDIO?: { fetch(url: string): Promise<Response> };
      GEMINI_API_KEY: string;
      TURNSTILE_SECRET: string;
      DAILY: {
        idFromName(name: string): unknown;
        get(id: unknown): {
          fetch(url: string, init: RequestInit): Promise<Response>;
        };
      };
      LIMIT: { limit: (arg: { key: string }) => Promise<{ success: boolean }> };
      BURST: { limit: (arg: { key: string }) => Promise<{ success: boolean }> };
    },
  ) {
    const path = new URL(request.url).pathname;
    const music = path === "/api/music";
    const orbit = path === "/api/orbit";
    const origin = "https://clarkrdnt.github.io";
    if (
      request.headers.get("Origin") !== origin ||
      (!music && !orbit && path !== "/api/chat")
    )
      return new Response(null, { status: 403 });
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": music ? "GET" : "POST",
      "Access-Control-Allow-Headers": "Content-Type, X-Turnstile-Token",
      "Access-Control-Max-Age": "600",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      Vary: "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers });
    const ip = request.headers.get("CF-Connecting-IP") || "anonymous";
    if (music) {
      if (request.method !== "GET")
        return new Response(null, { status: 405, headers });
      if (
        !(await env.LIMIT.limit({ key: "music:" + ip })).success ||
        !(await env.BURST.limit({ key: "music" })).success
      )
        return new Response(null, { status: 429, headers });
      try {
        const file = await env.ORBIT_AUDIO?.fetch(
          new URL("/ambient.m4a", request.url).href,
        );
        if (file?.ok)
          return musicResponse(
            new Uint8Array(await file.arrayBuffer()),
            request.headers.get("range"),
            headers,
          );
      } catch {
        /* Recording unavailable. */
      }
      return new Response(null, { status: 503, headers });
    }
    // Default to local answers outside the configured Philippine audience.
    if (
      !orbit &&
      (request as Request & { cf?: { country?: string } }).cf?.country !== "PH"
    )
      return Response.json({ topics: [] }, { headers });
    if (
      request.method !== "POST" ||
      request.headers.get("content-type") !== "application/json" ||
      Number(request.headers.get("content-length") ?? Infinity) > 512
    )
      return new Response(null, { status: 400, headers });

    if (!(await env.LIMIT.limit({ key: ip })).success)
      return new Response(null, { status: 429, headers });
    const body = await request.json().catch(() => null);
    if (orbit) {
      if (!(await env.BURST.limit({ key: "orbit" })).success)
        return new Response(null, { status: 429, headers });
      return unlock(body, env, headers);
    }
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).some((k) => !["ids", "previous", "speak"].includes(k))
    ) {
      return new Response(null, { status: 400, headers });
    }
    const voice = "speak" in body;
    if (
      voice
        ? Object.keys(body).length !== 1 || !validSpeech(body.speak)
        : !validChat(body)
    ) {
      return new Response(null, { status: 400, headers });
    }
    const token = request.headers.get("X-Turnstile-Token");
    if (!token || token.length > 2048 || !env.TURNSTILE_SECRET)
      return new Response(null, { status: 403, headers });
    // Share an extra budget across callers in each Cloudflare location.
    if (!(await env.BURST.limit({ key: "portfolio" })).success)
      return new Response(null, { status: 429, headers });
    if (!env.GEMINI_API_KEY)
      return new Response(null, { status: 503, headers });
    const kind = voice ? "voice" : "chat";
    try {
      const verify = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          signal: AbortSignal.timeout(4500),
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET,
            response: token,
            remoteip: ip,
          }),
        },
      );
      if (!verify.ok) return new Response(null, { status: 503, headers });
      const check = await verify.json();
      if (
        check.success !== true ||
        check.hostname !== new URL(origin).hostname ||
        check.action !== kind
      )
        return new Response(null, { status: 403, headers });
      const bytes = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(token),
      );
      const digest = btoa(String.fromCharCode(...new Uint8Array(bytes)));
      const ledger = env.DAILY.get(env.DAILY.idFromName("portfolio"));
      const slot = await ledger.fetch("https://budget/" + kind, {
        headers: { "X-Digest": digest },
      });
      if (slot.status !== 200)
        return new Response(null, {
          status: slot.status === 429 ? 429 : 403,
          headers,
        });
    } catch {
      return new Response(null, { status: 503, headers });
    }
    const res = await respond(body, env.GEMINI_API_KEY);
    return new Response(res.body, {
      status: res.status,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  },
};
