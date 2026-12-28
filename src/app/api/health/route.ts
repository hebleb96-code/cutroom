import { NextResponse } from "next/server";
import { catalogStats } from "@/lib/catalog";
import { stripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function GET() {
  const stats = await catalogStats();
  return NextResponse.json({ ok: true, stats, stripePreview: !stripeConfigured() });
}
