import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { milestoneAmounts, moneyFromQuote, splitOk } from "@/lib/orders";
import { requireSession } from "@/lib/session";

export async function GET() {
  const session = await requireSession();
  const orders = await sql("select * from orders where session_id = $1 order by created_at desc", [session.id]);
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as {
    proposalId?: string;
    paymentMode?: string;
    depositPct?: number;
    samplePct?: number;
    bulkPct?: number;
  } | null;
  if (!body?.proposalId || (body.paymentMode !== "direct" && body.paymentMode !== "protected")) {
    return NextResponse.json({ error: "Proposal and payment mode are required." }, { status: 400 });
  }
  const deposit = Number(body.depositPct ?? 30);
  const sample = Number(body.samplePct ?? 40);
  const bulk = Number(body.bulkPct ?? 30);
  if (!splitOk(deposit, sample, bulk)) {
    return NextResponse.json({ error: "Milestone percentages must be whole numbers that add up to 100." }, { status: 400 });
  }
  const proposals = await sql<{ id: string; job_id: string; supplier_name: string; project_quote: string | null; unit_price: string | null }>(
    "select id, job_id, supplier_name, project_quote, unit_price from proposals where id = $1",
    [body.proposalId],
  );
  if (!proposals[0]) return NextResponse.json({ error: "Unknown proposal" }, { status: 404 });
  const amount = moneyFromQuote(proposals[0].project_quote) || moneyFromQuote(proposals[0].unit_price);
  if (amount <= 0) return NextResponse.json({ error: "This proposal has no usable quote amount." }, { status: 400 });

  const existing = await sql<{ id: string }>(
    "select id from orders where session_id = $1 and proposal_id = $2",
    [session.id, body.proposalId],
  );
  if (existing[0]) return NextResponse.json({ id: existing[0].id });

  const id = crypto.randomUUID();
  const protectedPay = body.paymentMode === "protected";
  await sql(
    `insert into orders (id, session_id, proposal_id, job_id, supplier_name, title, amount_cents, payment_mode, status, deposit_pct, sample_pct, bulk_pct)
     values ($1,$2,$3,$4,$5,$6,$7,$8,'open',$9,$10,$11)`,
    [id, session.id, proposals[0].id, proposals[0].job_id, proposals[0].supplier_name, `${proposals[0].supplier_name} order`, amount, body.paymentMode, deposit, sample, bulk],
  );
  for (const milestone of milestoneAmounts(amount, deposit, sample, bulk, protectedPay)) {
    await sql(
      `insert into order_milestones (id, order_id, stage, title, percent, amount_cents, fee_cents, status)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [crypto.randomUUID(), id, milestone.stage, milestone.title, milestone.percent, milestone.amount_cents, milestone.fee_cents, protectedPay ? "unpaid" : "direct"],
    );
  }
  await sql(
    `insert into proposal_decisions (session_id, proposal_id, state) values ($1,$2,'accept')
     on conflict (session_id, proposal_id) do update set state = 'accept', updated_at = now()`,
    [session.id, body.proposalId],
  );
  return NextResponse.json({ id });
}
