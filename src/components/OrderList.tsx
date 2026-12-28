import Link from "next/link";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";

export async function OrderList() {
  const session = await requireSession();
  const orders = await sql<{ id: string; title: string; payment_mode: string; amount_cents: number }>(
    "select id, title, payment_mode, amount_cents from orders where session_id = $1 order by created_at desc",
    [session.id],
  );
  if (!orders.length) return null;
  return (
    <section style={{ marginTop: 28 }}>
      <h2>Orders</h2>
      {orders.map((order) => (
        <p key={order.id}>
          <Link className="text-link" href={`/orders/${order.id}`}>{order.title}</Link>
          {" · "}
          {order.payment_mode === "protected" ? "CutRoom Protected Pay" : "Direct Pay · 0% Commission"}
          {" · "}
          {(order.amount_cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })}
        </p>
      ))}
    </section>
  );
}
