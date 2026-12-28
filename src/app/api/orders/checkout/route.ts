import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { getStripe, stripeConfigured } from "@/lib/stripe";

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as { orderId?: string; milestoneId?: string } | null;
  if (!body?.orderId || !body.milestoneId) {
    return NextResponse.json({ error: "Order and milestone are required." }, { status: 400 });
  }
  if (!stripeConfigured() || !process.env.STRIPE_WEBHOOK_SECRET?.trim()) {
    return NextResponse.json({
      error: "Payments not configured yet",
      unavailable: true,
    }, { status: 503 });
  }
  const orders = await sql<{ id: string; session_id: string; payment_mode: string; title: string }>(
    "select id, session_id, payment_mode, title from orders where id = $1",
    [body.orderId],
  );
  if (!orders[0] || orders[0].session_id !== session.id) {
    return NextResponse.json({ error: "Unknown order" }, { status: 404 });
  }
  if (orders[0].payment_mode !== "protected") {
    return NextResponse.json({ error: "Direct Pay settles off CutRoom. No in-app charge is created." }, { status: 400 });
  }
  const milestones = await sql<{ id: string; title: string; amount_cents: number; fee_cents: number; status: string }>(
    "select id, title, amount_cents, fee_cents, status from order_milestones where id = $1 and order_id = $2",
    [body.milestoneId, body.orderId],
  );
  if (!milestones[0]) return NextResponse.json({ error: "Unknown milestone" }, { status: 404 });
  if (milestones[0].status === "funded" || milestones[0].status === "paid") {
    return NextResponse.json({ error: "This milestone is already funded." }, { status: 400 });
  }
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json({ error: "Payments not configured yet", unavailable: true }, { status: 503 });
  }
  const origin = new URL(req.url).origin;
  const checkout = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: milestones[0].amount_cents,
          product_data: { name: `${orders[0].title} · ${milestones[0].title}` },
        },
      },
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: milestones[0].fee_cents,
          product_data: { name: "CutRoom buyer-protection fee · 2.5%" },
        },
      },
    ],
    success_url: `${origin}/orders/${orders[0].id}?checkout=return`,
    cancel_url: `${origin}/orders/${orders[0].id}?checkout=cancel`,
    client_reference_id: session.id,
    metadata: {
      kind: "escrow",
      session_id: session.id,
      order_id: orders[0].id,
      milestone_id: milestones[0].id,
    },
  });
  await sql("update order_milestones set stripe_checkout_id = $1 where id = $2", [checkout.id, milestones[0].id]);
  return NextResponse.json({ url: checkout.url });
}
