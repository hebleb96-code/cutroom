import { NextResponse } from "next/server";
import { planToCsv, type GarmentPlan } from "@/lib/garment";
import { paidBrand, requireSession } from "@/lib/session";

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as { plan?: GarmentPlan; format?: string } | null;
  if (!body?.plan?.bom) return NextResponse.json({ error: "Missing plan" }, { status: 400 });
  if (!paidBrand(session.plan) && session.plan !== "free") {
    return NextResponse.json({ error: "Upgrade to export" }, { status: 402 });
  }
  // Free tier can export during the open beta so the studio stays usable; paid plans keep unlimited exports.
  if (body.format === "csv") {
    return new NextResponse(planToCsv(body.plan), {
      headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=cutroom-bom.csv" },
    });
  }
  return NextResponse.json(body.plan);
}
