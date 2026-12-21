import { NextResponse } from "next/server";
import { getStripe, stripeConfigured } from "../../../../lib/stripe";
import { requireSession } from "../../../../lib/session";
import { sql } from "../../../../lib/db";

export async function POST(req: Request) {
  const session = await requireSession();
  if (!stripeConfigured()) {
    await sql("update sessions set plan = 'free' where id = $1", [session.id]);
    return NextResponse.json({ message: "Preview Mode: subscription cancelled on this session. Plan is Free.", url: "/pricing" });
  }
  const stripe = getStripe();
  if (!stripe || !session.stripe_customer_id) {
    return NextResponse.json({ message: "No Stripe customer is attached to this session yet." }, { status: 400 });
  }
  const origin = new URL(req.url).origin;
  const portal = await stripe.billingPortal.sessions.create({
    customer: session.stripe_customer_id,
    return_url: `${origin}/pricing`,
  });
  return NextResponse.json({ url: portal.url });
}
