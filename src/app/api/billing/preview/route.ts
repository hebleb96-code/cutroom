import { NextResponse } from "next/server";
import { requireSession } from "@/lib/session";

export async function POST() {
  const session = await requireSession();
  return NextResponse.json({
    error: "Checkout is unavailable until Stripe is connected and a payment is confirmed. This browser stays on the free plan.",
    unavailable: true,
    plan: session.plan,
    connects: session.connects,
  });
}
