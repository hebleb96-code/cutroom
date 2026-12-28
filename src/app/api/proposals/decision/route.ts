import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";

const STATES = new Set(["accept", "shortlist", "decline", "clear"]);

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as { proposalId?: string; state?: string } | null;
  if (!body?.proposalId || !body.state || !STATES.has(body.state)) {
    return NextResponse.json({ error: "Proposal and state are required." }, { status: 400 });
  }
  const found = await sql("select id from proposals where id = $1", [body.proposalId]);
  if (!found.length) return NextResponse.json({ error: "Unknown proposal" }, { status: 404 });
  if (body.state === "clear") {
    await sql("delete from proposal_decisions where session_id = $1 and proposal_id = $2", [session.id, body.proposalId]);
    return NextResponse.json({ ok: true, state: null });
  }
  await sql(
    `insert into proposal_decisions (session_id, proposal_id, state) values ($1,$2,$3)
     on conflict (session_id, proposal_id) do update set state = excluded.state, updated_at = now()`,
    [session.id, body.proposalId, body.state],
  );
  return NextResponse.json({ ok: true, state: body.state });
}
