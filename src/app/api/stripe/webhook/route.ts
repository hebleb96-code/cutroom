import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { PLANS, getStripe, type PlanId } from "@/lib/stripe";

async function applyEscrowCheckout(obj: {
  id?: string;
  payment_status?: string | null;
  metadata?: { kind?: string; session_id?: string; order_id?: string; milestone_id?: string } | null;
}) {
  if (obj.payment_status !== "paid" || !obj.id || obj.metadata?.kind !== "escrow") return false;
  const sessionId = obj.metadata.session_id;
  const orderId = obj.metadata.order_id;
  const milestoneId = obj.metadata.milestone_id;
  if (!sessionId || !orderId || !milestoneId) return true;
  const recorded = await sql<{ id: string }>(
    "insert into stripe_checkouts (id, session_id, plan) values ($1, $2, $3) on conflict (id) do nothing returning id",
    [obj.id, sessionId, "escrow"],
  );
  if (!recorded.length) return true;
  await sql(
    `update order_milestones set status = 'funded', funded_at = now(), stripe_checkout_id = $1
     where id = $2 and order_id = $3 and status <> 'funded' and status <> 'paid'`,
    [obj.id, milestoneId, orderId],
  );
  return true;
}

async function applyPaidCheckout(obj: {
  id?: string;
  payment_status?: string | null;
  metadata?: { session_id?: string; plan?: string } | null;
  client_reference_id?: string | null;
  customer?: string | { id?: string } | null;
}) {
  if (obj.payment_status !== "paid" || !obj.id) return;
  const sessionId = obj.metadata?.session_id || obj.client_reference_id;
  const plan = obj.metadata?.plan as PlanId | undefined;
  if (!sessionId || !plan || !(plan in PLANS)) return;
  const customer = typeof obj.customer === "string" ? obj.customer : null;
  const recorded = await sql<{ id: string }>(
    "insert into stripe_checkouts (id, session_id, plan) values ($1, $2, $3) on conflict (id) do nothing returning id",
    [obj.id, sessionId, plan],
  );
  if (!recorded.length) return;
  if (plan === "connects_20") {
    await sql(
      "update sessions set connects = connects + 20, billing_confirmed = true, stripe_customer_id = coalesce($2, stripe_customer_id) where id = $1",
      [sessionId, customer],
    );
  } else if (plan === "connects_50") {
    await sql(
      "update sessions set connects = connects + 50, billing_confirmed = true, stripe_customer_id = coalesce($2, stripe_customer_id) where id = $1",
      [sessionId, customer],
    );
  } else {
    await sql(
      "update sessions set plan = $2, audience = $3, billing_confirmed = true, stripe_customer_id = coalesce($4, stripe_customer_id) where id = $1",
      [sessionId, plan, PLANS[plan].audience, customer],
    );
  }
}

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) {
    return NextResponse.json({ received: true, unavailable: true });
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
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const escrow = await applyEscrowCheckout(event.data.object);
    if (!escrow) await applyPaidCheckout(event.data.object);
  }
  return NextResponse.json({ received: true });
}
