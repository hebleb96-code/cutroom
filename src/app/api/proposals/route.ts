import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { paidSupply, requireSession } from "@/lib/session";

export async function GET(req: Request) {
  await requireSession();
  const jobId = new URL(req.url).searchParams.get("jobId") ?? "";
  const proposals = await sql(
    `select id, supplier_name, unit_price, project_quote, sample_lead_days, bulk_lead_days, moq, pitch
     from proposals where job_id = $1 order by created_at asc`,
    [jobId],
  );
  return NextResponse.json({ proposals });
}

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!body?.jobId || !body.supplierName || !body.pitch) {
    return NextResponse.json({ error: "Job, name, and pitch are required." }, { status: 400 });
  }
  const job = await sql("select id from jobs where id = $1", [body.jobId]);
  if (!job.length) return NextResponse.json({ error: "Unknown job" }, { status: 404 });
  if (!paidSupply(session.plan)) {
    if (session.connects <= 0) return NextResponse.json({ error: "No connects left. Buy a connects pack or upgrade to Supply Pro." }, { status: 402 });
    await sql("update sessions set connects = connects - 1 where id = $1", [session.id]);
  }
  const id = crypto.randomUUID();
  await sql(
    `insert into proposals (id, job_id, session_id, supplier_name, unit_price, project_quote, sample_lead_days, bulk_lead_days, moq, pitch)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      id, body.jobId, session.id, body.supplierName.slice(0, 120), (body.unitPrice ?? "").slice(0, 40),
      (body.projectQuote ?? "").slice(0, 40), Number(body.sampleLeadDays || 0), Number(body.bulkLeadDays || 0),
      (body.moq ?? "").slice(0, 40), body.pitch.slice(0, 1200),
    ],
  );
  return NextResponse.json({ id });
}
