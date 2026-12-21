import { NextResponse } from "next/server";
import { buildPlan, maybeEnhanceWithLlm, type BriefInput } from "@/lib/garment";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as BriefInput | null;
  if (!body || typeof body.brief !== "string" || body.brief.trim().length < 3) {
    return NextResponse.json({ error: "Describe the garment in a short brief." }, { status: 400 });
  }
  if (body.brief.length > 2000) {
    return NextResponse.json({ error: "Brief is too long." }, { status: 400 });
  }
  const plan = await maybeEnhanceWithLlm(buildPlan(body));
  return NextResponse.json({ plan });
}
