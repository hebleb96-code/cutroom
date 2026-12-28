import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderRoom } from "@/components/OrderRoom";
import { sql } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const session = await requireSession();
  const { id } = await params;
  const orders = await sql<{
    id: string; session_id: string; supplier_name: string; title: string; amount_cents: number; payment_mode: string; status: string;
  }>("select id, session_id, supplier_name, title, amount_cents, payment_mode, status from orders where id = $1", [id]);
  if (!orders[0] || orders[0].session_id !== session.id) notFound();
  const milestones = await sql<{ id: string; stage: number; title: string; percent: number; amount_cents: number; fee_cents: number; status: string }>(
    "select id, stage, title, percent, amount_cents, fee_cents, status from order_milestones where order_id = $1 order by stage",
    [id],
  );
  return (
    <main className="wrap page">
      <p><Link className="text-link" href="/projects/ht-001">Back to the project</Link></p>
      <h1>{orders[0].title}</h1>
      <p className="lede">{orders[0].supplier_name}</p>
      <OrderRoom orderId={orders[0].id} paymentMode={orders[0].payment_mode} amountCents={orders[0].amount_cents} milestones={milestones} />
    </main>
  );
}
