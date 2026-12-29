import { letterSignals } from "../src/morse.ts";
export type OrbitSettings = {
  ORBIT_CODE?: string;
  ORBIT_LETTER?: string;
  ORBIT_FACTS?: string;
};

// Only share facts suitable for anyone who knows the Easter egg.

export function unlock(
  body: unknown,
  config: OrbitSettings,
  headers: Record<string, string>,
) {
  const deny = (status: number) => new Response(null, { status, headers });
  if (
    !body ||
    typeof body !== "object" ||
    !("code" in body) ||
    Object.keys(body).some((k) => k !== "code" && k !== "key") ||
    typeof body.code !== "string" ||
    !body.code ||
    body.code.length > 64
  )
    return deny(400);
  if (!config.ORBIT_CODE || !config.ORBIT_FACTS) return deny(503);
  if (body.code !== config.ORBIT_CODE) return deny(403);
  try {
    const facts = JSON.parse(config.ORBIT_FACTS);
    if (
      !facts ||
      typeof facts !== "object" ||
      Array.isArray(facts) ||
      Object.keys(facts).length === 0 ||
      (("hint" in facts || "morse" in facts) &&
        (!facts.admiration ||
          !facts.hint ||
          !/^[.-]{1,4}$/.test(facts.morse))) ||
      Object.entries(facts).some(
        ([key, value]) =>
          ![
            "likes",
            "birthday",
            "nicknames",
            "watchlist",
            "family",
            "languages",
            "admiration",
            "hint",
            "morse",
            "pets",
            "hobbies",
            "music",
          ].includes(key) ||
          typeof value !== "string" ||
          !value.trim() ||
          value.length > 360,
      )
    )
      return deny(503);
    if ("key" in body) {
      if (typeof body.key !== "string" || !body.key || body.key.length > 4)
        return deny(400);
      if (!config.ORBIT_LETTER || !facts.morse) return deny(503);
      const { initial, letter, postscript } = JSON.parse(config.ORBIT_LETTER);
      if (
        typeof initial !== "string" ||
        !/^[A-Z]$/.test(initial) ||
        letterSignals[initial.charCodeAt(0) - 65] !== facts.morse ||
        typeof letter !== "string" ||
        !letter.trim() ||
        letter.length > 8000 ||
        (postscript !== undefined &&
          (typeof postscript !== "string" || postscript.length > 360))
      )
        return deny(503);
      if (body.key !== initial && body.key !== facts.morse) return deny(403);
      return Response.json({ letter, postscript }, { headers });
    }
    return Response.json(facts, { headers });
  } catch {
    return deny(503);
  }
}

export function musicResponse(
  bytes: Uint8Array<ArrayBuffer>,
  range: string | null,
  headers: Record<string, string>,
) {
  const base = {
    ...headers,
    "Content-Type": "audio/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
  };
  if (!range) return new Response(bytes, { headers: base });
  const match = /^bytes=(\d+)-(\d*)$/.exec(range);
  const start = Number(match?.[1]);
  const end = Math.min(
    Number(match?.[2] || bytes.length - 1),
    bytes.length - 1,
  );
  if (!match || start > end)
    return new Response(null, {
      status: 416,
      headers: { ...base, "Content-Range": "bytes */" + bytes.length },
    });
  return new Response(bytes.subarray(start, end + 1), {
    status: 206,
    headers: {
      ...base,
      "Content-Range": "bytes " + start + "-" + end + "/" + bytes.length,
    },
  });
}
