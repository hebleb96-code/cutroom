import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";

type CheckItem = { item: string; done: boolean };

function parseChecklist(value: CheckItem[] | string) {
  return typeof value === "string" ? JSON.parse(value) as CheckItem[] : value;
}

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as { projectId?: string; id?: string; action?: string; item?: string } | null;
  if (!body?.projectId || !body.id || (body.action !== "approve" && body.action !== "hold" && body.action !== "toggle")) {
    return NextResponse.json({ error: "Invalid milestone update" }, { status: 400 });
  }
  const projects = await sql<{ id: string; session_id: string | null }>(
    "select id, session_id from projects where id = $1",
    [body.projectId],
  );
  if (!projects.length) return NextResponse.json({ error: "Unknown project" }, { status: 404 });
  const owner = projects[0].session_id;
  if (owner && owner !== session.id) {
    return NextResponse.json({ error: "Only the project owner can update these gates." }, { status: 403 });
  }

  const rows = await sql<{ id: string; checklist: CheckItem[] | string; escrow_status: string }>(
    "select id, checklist, escrow_status from milestones where id = $1 and project_id = $2",
    [body.id, body.projectId],
  );
  if (!rows.length) return NextResponse.json({ error: "Unknown milestone" }, { status: 404 });

  let checklist = parseChecklist(rows[0].checklist);
  let escrowStatus = rows[0].escrow_status;
  if (!owner) {
    const notes = await sql<{ checklist: CheckItem[] | string; escrow_status: string }>(
      "select checklist, escrow_status from milestone_notes where session_id = $1 and milestone_id = $2",
      [session.id, body.id],
    );
    if (notes[0]) {
      checklist = parseChecklist(notes[0].checklist);
      escrowStatus = notes[0].escrow_status;
    }
  }

  if (body.action === "toggle") {
    const next = checklist.map((entry) => entry.item === body.item ? { ...entry, done: !entry.done } : entry);
    if (!owner) {
      await sql(
        `insert into milestone_notes (session_id, milestone_id, checklist, escrow_status)
         values ($1, $2, $3::jsonb, $4)
         on conflict (session_id, milestone_id) do update set checklist = excluded.checklist, escrow_status = excluded.escrow_status`,
        [session.id, body.id, JSON.stringify(next), escrowStatus],
      );
    } else {
      await sql("update milestones set checklist = $1::jsonb where id = $2", [JSON.stringify(next), body.id]);
    }
    return NextResponse.json({ checklist: next });
  }

  if (body.action === "approve" && checklist.some((entry) => !entry.done)) {
    return NextResponse.json({ error: "Complete the checklist before releasing this milestone." }, { status: 400 });
  }
  const status = body.action === "approve" ? "released" : "held";
  if (!owner) {
    await sql(
      `insert into milestone_notes (session_id, milestone_id, checklist, escrow_status)
       values ($1, $2, $3::jsonb, $4)
       on conflict (session_id, milestone_id) do update set checklist = excluded.checklist, escrow_status = excluded.escrow_status`,
      [session.id, body.id, JSON.stringify(checklist), status],
    );
    if (body.action === "approve") {
      const saved = await sql<{ current_stage: number }>(
        "select current_stage from project_progress where session_id = $1 and project_id = $2",
        [session.id, body.projectId],
      );
      const base = await sql<{ current_stage: number }>("select current_stage from projects where id = $1", [body.projectId]);
      const nextStage = Math.min((saved[0]?.current_stage ?? base[0]?.current_stage ?? 1) + 1, 10);
      await sql(
        `insert into project_progress (session_id, project_id, current_stage) values ($1, $2, $3)
         on conflict (session_id, project_id) do update set current_stage = excluded.current_stage`,
        [session.id, body.projectId, nextStage],
      );
    }
  } else {
    await sql(
      "update milestones set escrow_status = $1, released_at = case when $1 = 'released' then now() else null end where id = $2",
      [status, body.id],
    );
    if (body.action === "approve") {
      await sql("update projects set current_stage = least(current_stage + 1, 10) where id = $1", [body.projectId]);
    }
  }
  return NextResponse.json({ escrow_status: status });
}
