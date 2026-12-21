import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!body?.title || !body.stage || !body.roleNeeded || !body.description) {
    return NextResponse.json({ error: "Title, stage, role, and brief are required." }, { status: 400 });
  }
  const id = crypto.randomUUID();
  await sql(
    `insert into jobs (id, session_id, title, stage, role_needed, garment_category, budget, moq, description, milestones, tech_pack, status, is_sample)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'open', false)`,
    [
      id, session.id, body.title.slice(0, 160), body.stage.slice(0, 80), body.roleNeeded.slice(0, 40),
      (body.garmentCategory ?? "").slice(0, 80), (body.budget ?? "").slice(0, 80), (body.moq ?? "").slice(0, 80),
      body.description.slice(0, 2000), (body.milestones ?? "").slice(0, 400), (body.description ?? "").slice(0, 2000),
    ],
  );
  return NextResponse.json({ id });
}
