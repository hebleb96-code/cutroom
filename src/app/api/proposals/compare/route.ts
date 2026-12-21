import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";

type Proposal = {
  id: string;
  supplier_name: string;
  unit_price: string;
  moq: string;
  sample_lead_days: number;
  bulk_lead_days: number;
  pitch: string;
};

function money(value: string) {
  const n = Number(String(value).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : null;
}

export async function POST(req: Request) {
  await requireSession();
  const body = (await req.json().catch(() => null)) as { jobId?: string } | null;
  if (!body?.jobId) return NextResponse.json({ error: "Missing job" }, { status: 400 });
  const jobs = await sql<{ moq: string; budget: string }>("select moq, budget from jobs where id = $1", [body.jobId]);
  const proposals = await sql<Proposal>(
    `select id, supplier_name, unit_price, moq, sample_lead_days, bulk_lead_days, pitch
     from proposals where job_id = $1`,
    [body.jobId],
  );
  const flags: string[] = [];
  const targetMoq = money(jobs[0]?.moq ?? "");
  const prices = proposals.map((p) => money(p.unit_price)).filter((n): n is number => n !== null);
  const median = prices.sort((a, b) => a - b)[Math.floor(prices.length / 2)] ?? null;

  for (const p of proposals) {
    const price = money(p.unit_price);
    const moq = money(p.moq);
    if (median && price && price < median * 0.6) flags.push(`${p.supplier_name}: unit price is far below the other quotes. Ask what cloth, stitch, and subcontracting the price assumes.`);
    if (targetMoq && moq && moq > targetMoq) flags.push(`${p.supplier_name}: MOQ ${p.moq} is above the job target of ${jobs[0]?.moq}.`);
    if (p.bulk_lead_days > 0 && p.bulk_lead_days < 14) flags.push(`${p.supplier_name}: bulk lead time under 14 days is unusually short for cut-and-sew. Confirm capacity.`);
    if (!/cert|gots|oeko|wrap|bsci|aql/i.test(p.pitch) && /factory|cmt|package/i.test(p.pitch + p.supplier_name)) {
      flags.push(`${p.supplier_name}: pitch does not mention certification or QC proof.`);
    }
  }
  if (!proposals.length) flags.push("No proposals to compare yet.");
  if (!flags.length) flags.push("No automatic red flags. Still confirm fabric, PP sample, and AQL terms in writing.");
  return NextResponse.json({ proposals, flags });
}
