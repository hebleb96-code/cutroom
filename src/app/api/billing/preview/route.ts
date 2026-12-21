import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { PLANS, stripeConfigured, type PlanId } from "@/lib/stripe";

export async function POST(req: Request) {
  if (stripeConfigured() && process.env.STRIPE_PRICE_BRAND_STARTER) {
    return NextResponse.json({ error: "Preview checkout is disabled when live Stripe prices are configured." }, { status: 400 });
  }
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as { plan?: string } | null;
  const plan = body?.plan as PlanId | undefined;
  if (!plan || !(plan in PLANS)) return NextResponse.json({ error: "Unknown plan" }, { status: 400 });
  if (plan === "connects_20" || plan === "connects_50") {
    const add = plan === "connects_20" ? 20 : 50;
    await sql("update sessions set connects = least(connects + $2, 60) where id = $1", [session.id, add]);
  } else {
    await sql("update sessions set plan = $1, audience = $2 where id = $3", [plan, PLANS[plan].audience, session.id]);
  }
  const rows = await sql<{ plan: string; connects: number }>("select plan, connects from sessions where id = $1", [session.id]);
  return NextResponse.json(rows[0]);
}
