import { vocabulary } from "../src/topics.ts";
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
// Only approved project descriptions can reach speech synthesis.
async function narrate(ids: unknown, key: string) {
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 2 ||
    !ids.every(
      (id) =>
        typeof id === "string" && (id === "welcome" || narrated.includes(id)),
    )
  )
    return Response.json({ audio: null });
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
    if (!r.ok) return Response.json({ audio: null, status: r.status });
    const result = await r.json();
    for (const step of result.steps ?? []) {
      if (step.type !== "model_output") continue;
      for (const part of step.content ?? []) {
        if (part.type === "audio" && typeof part.data === "string")
          return Response.json({ audio: part.data });
      }
    }
  } catch {
    /* The browser can speak the answer without Gemini. */
  }
  return Response.json({ audio: null });
}
export async function respond(data: unknown, key: string | undefined) {
  if (!key) return Response.json({ topics: [] });
  if (data && typeof data === "object" && "speak" in data)
    return narrate(data.speak, key);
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
    return new Response(null, { status: 400 });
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
    env: {
      GEMINI_API_KEY: string;
      LIMIT: { limit: (arg: { key: string }) => Promise<{ success: boolean }> };
      BURST: { limit: (arg: { key: string }) => Promise<{ success: boolean }> };
    },
  ) {
    const origin = "https://clarkrdnt.github.io";
    if (
      request.headers.get("Origin") !== origin ||
      new URL(request.url).pathname != "/api/chat"
    )
      return new Response(null, { status: 403 });
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      Vary: "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers });
    // Default to local answers outside the configured Philippine audience.
    if (
      (request as Request & { cf?: { country?: string } }).cf?.country !== "PH"
    )
      return Response.json({ topics: [] }, { headers });
    if (
      request.method !== "POST" ||
      request.headers.get("content-type") !== "application/json" ||
      Number(request.headers.get("content-length") ?? Infinity) > 512
    )
      return new Response(null, { status: 400, headers });
    const ip = request.headers.get("CF-Connecting-IP") || "anonymous";
    if (!(await env.LIMIT.limit({ key: ip })).success)
      return new Response(null, { status: 429, headers });
    const body = await request.json().catch(() => null);
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).some((k) => !["ids", "previous", "speak"].includes(k))
    ) {
      return new Response(null, { status: 400, headers });
    }
    // Share an extra budget across callers in each Cloudflare location.
    if (!(await env.BURST.limit({ key: "portfolio" })).success)
      return new Response(null, { status: 429, headers });
    const res = await respond(body, env.GEMINI_API_KEY);
    return new Response(res.body, {
      status: res.status,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  },
};
