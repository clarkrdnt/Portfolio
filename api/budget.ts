// All edge locations share this one SQLite-backed Durable Object. Its public
// interface is a service binding only, never a URL exposed by the Worker.
type Sql = { exec(query: string, ...bindings: string[]): Iterable<unknown> };
type Kind = "chat" | "voice";
const limits = { chat: 100, voice: 20 };
const day = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const dayKey = (now: Date) => day.format(now);

export function reserve(sql: Sql, kind: Kind, digest: string, now: Date) {
  const today = dayKey(now);
  sql.exec(
    "CREATE TABLE IF NOT EXISTS calls (digest TEXT PRIMARY KEY, day TEXT NOT NULL, kind TEXT NOT NULL)",
  );
  // Retain yesterday too, so a fresh token cannot be reused across midnight.
  sql.exec("DELETE FROM calls WHERE day < date(?, '-1 day')", today);
  // The count and reservation are one SQL statement. A failed upstream call
  // still counts. A duplicate digest cannot reserve a second slot.
  const result = sql.exec(
    `INSERT INTO calls (digest,day,kind)
   SELECT ?,?,? WHERE (SELECT COUNT(*) FROM calls WHERE day=? AND kind=?) < CAST(? AS INTEGER)
   ON CONFLICT(digest) DO NOTHING RETURNING 1`,
    digest,
    today,
    kind,
    today,
    kind,
    String(limits[kind]),
  );
  if ([...result].length) return 200;
  return [...sql.exec("SELECT 1 FROM calls WHERE digest=?", digest)].length
    ? 403
    : 429;
}

export class DailyBudget {
  private sql: Sql;
  constructor(state: { storage: { sql: Sql } }) {
    this.sql = state.storage.sql;
  }
  async fetch(request: Request) {
    const kind = new URL(request.url).pathname.slice(1);
    const digest = request.headers.get("X-Digest");
    if ((kind !== "chat" && kind !== "voice") || !digest)
      return new Response(null, { status: 400 });
    return new Response(null, {
      status: reserve(this.sql, kind, digest, new Date()),
    });
  }
}
