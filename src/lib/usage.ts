import { sql } from "./db";

const HOUR_MS = 60 * 60 * 1000;
const STUDIO_LIMIT = 8;

export async function allowStudioModel(sessionId: string) {
  const rows = await sql<{ hits: number; window_start: string | Date }>(
    "select hits, window_start from usage_windows where session_id = $1 and bucket = $2",
    [sessionId, "studio_llm"],
  );
  const now = Date.now();
  const open = !rows[0] || now - new Date(rows[0].window_start).getTime() >= HOUR_MS;
  if (open) {
    await sql(
      `insert into usage_windows (session_id, bucket, window_start, hits) values ($1, $2, now(), 1)
       on conflict (session_id, bucket) do update set window_start = now(), hits = 1`,
      [sessionId, "studio_llm"],
    );
    return true;
  }
  if (rows[0].hits >= STUDIO_LIMIT) return false;
  await sql("update usage_windows set hits = hits + 1 where session_id = $1 and bucket = $2", [sessionId, "studio_llm"]);
  return true;
}
