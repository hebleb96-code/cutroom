import { NextResponse } from "next/server";
import { getStripe, PLANS, priceIdFor, stripeConfigured, type PlanId } from "../../../../lib/stripe";
import { requireSession } from "../../../../lib/session";
import { sql } from "../../../../lib/db";

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as { plan?: string } | null;
  const plan = body?.plan as PlanId | undefined;
  if (!plan || !(plan in PLANS)) return NextResponse.json({ error: "Unknown plan" }, { status: 400 });

  if (!stripeConfigured()) {
    return NextResponse.json({
      error: "Checkout is unavailable until Stripe is connected and a payment is confirmed. This browser stays on the free plan.",
      unavailable: true,
      plan: session.plan,
      connects: session.connects,
    });
  }

  const stripe = getStripe();
  const price = priceIdFor(plan);
  if (!stripe || !price) {
    return NextResponse.json({
      error: "Checkout is unavailable for this plan until its Stripe price is connected and a payment is confirmed. This browser stays on the free plan.",
      unavailable: true,
      plan: session.plan,
      connects: session.connects,
    });
  }

  const origin = new URL(req.url).origin;
  const checkout = await stripe.checkout.sessions.create({
    mode: plan.startsWith("connects_") ? "payment" : "subscription",
    line_items: [{ price, quantity: 1 }],
    success_url: `${origin}/pricing?checkout=success`,
    cancel_url: `${origin}/pricing?checkout=cancel`,
    client_reference_id: session.id,
    metadata: { plan, session_id: session.id },
  });
  if (checkout.customer && typeof checkout.customer === "string") {
    await sql("update sessions set stripe_customer_id = $1 where id = $2", [checkout.customer, session.id]);
  }
  return NextResponse.json({ url: checkout.url });
}
