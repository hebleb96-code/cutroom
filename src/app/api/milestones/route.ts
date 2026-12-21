import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";

export async function POST(req: Request) {
  await requireSession();
  const body = (await req.json().catch(() => null)) as { projectId?: string; id?: string; action?: string; item?: string } | null;
  if (!body?.projectId || !body.id || (body.action !== "approve" && body.action !== "hold" && body.action !== "toggle")) {
    return NextResponse.json({ error: "Invalid milestone update" }, { status: 400 });
  }
  const rows = await sql<{ id: string; checklist: { item: string; done: boolean }[] | string }>(
    "select id, checklist from milestones where id = $1 and project_id = $2",
    [body.id, body.projectId],
  );
  if (!rows.length) return NextResponse.json({ error: "Unknown milestone" }, { status: 404 });
  const checklist = typeof rows[0].checklist === "string" ? JSON.parse(rows[0].checklist) as { item: string; done: boolean }[] : rows[0].checklist;
  if (body.action === "toggle") {
    const next = checklist.map((entry) => entry.item === body.item ? { ...entry, done: !entry.done } : entry);
    await sql("update milestones set checklist = $1::jsonb where id = $2", [JSON.stringify(next), body.id]);
    return NextResponse.json({ checklist: next });
  }
  if (body.action === "approve" && checklist.some((entry) => !entry.done)) {
    return NextResponse.json({ error: "Complete the checklist before releasing this milestone." }, { status: 400 });
  }
  const status = body.action === "approve" ? "released" : "held";
  await sql(
    "update milestones set escrow_status = $1, released_at = case when $1 = 'released' then now() else null end where id = $2",
    [status, body.id],
  );
  if (body.action === "approve") {
    await sql("update projects set current_stage = least(current_stage + 1, 10) where id = $1", [body.projectId]);
  }
  return NextResponse.json({ escrow_status: status });
}
