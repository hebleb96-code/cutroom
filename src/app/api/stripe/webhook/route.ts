import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { sql } from "@/lib/db";

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) {
    return NextResponse.json({ received: true, preview: true });
  }
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  const payload = await req.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
  if (event.type === "checkout.session.completed") {
    const obj = event.data.object;
    const sessionId = obj.metadata?.session_id || obj.client_reference_id;
    const plan = obj.metadata?.plan;
    if (sessionId && plan) {
      if (plan === "connects_20") await sql("update sessions set connects = connects + 20, stripe_customer_id = coalesce($2, stripe_customer_id) where id = $1", [sessionId, typeof obj.customer === "string" ? obj.customer : null]);
      else if (plan === "connects_50") await sql("update sessions set connects = connects + 50, stripe_customer_id = coalesce($2, stripe_customer_id) where id = $1", [sessionId, typeof obj.customer === "string" ? obj.customer : null]);
      else await sql("update sessions set plan = $2, stripe_customer_id = coalesce($3, stripe_customer_id) where id = $1", [sessionId, plan, typeof obj.customer === "string" ? obj.customer : null]);
    }
  }
  return NextResponse.json({ received: true });
}
