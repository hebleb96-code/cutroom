"use client";

import { useState } from "react";

type Milestone = {
  id: string;
  stage: number;
  title: string;
  percent: number;
  amount_cents: number;
  fee_cents: number;
  status: string;
};

function cash(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function OrderRoom({
  orderId,
  paymentMode,
  amountCents,
  milestones,
}: {
  orderId: string;
  paymentMode: string;
  amountCents: number;
  milestones: Milestone[];
}) {
  const [status, setStatus] = useState("");
  const protectedPay = paymentMode === "protected";
  const feeTotal = milestones.reduce((sum, row) => sum + row.fee_cents, 0);

  async function fund(milestoneId: string) {
    const res = await fetch("/api/orders/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderId, milestoneId }),
    });
    const data = await res.json();
    if (data.url) {
      window.location.href = data.url;
      return;
    }
    setStatus(data.error || "Payments not configured yet");
  }

  return (
    <section className="ticket" style={{ marginTop: 22 }}>
      <p className="meta"><i />{protectedPay ? "CutRoom Protected Pay" : "Direct Pay · 0% Commission"}</p>
      <h2>{protectedPay ? "Milestone protection" : "Purchase order summary"}</h2>
      <p className="spec">Order total {cash(amountCents)}</p>
      {protectedPay ? (
        <p>Optional buyer-protection fee: 2.5% paid by the brand. Factory commission: 0%. A milestone becomes Funded only after Stripe confirms the payment.</p>
      ) : (
        <p>Brand and factory settle directly by wire, ACH, or invoice. CutRoom commission is 0%. CutRoom does not collect this payment.</p>
      )}
      {protectedPay ? <p className="spec">Protection fee total {cash(feeTotal)} · brand pays {cash(amountCents + feeTotal)}</p> : null}
      {milestones.map((row) => (
        <article key={row.id} style={{ marginTop: 16 }}>
          <p className="spec small">Milestone {row.stage} · {row.percent}% · {row.status}</p>
          <h3>{row.title}</h3>
          <p className="spec">{cash(row.amount_cents)}{protectedPay ? ` + ${cash(row.fee_cents)} protection fee` : ""}</p>
          {protectedPay && row.status !== "funded" && row.status !== "paid" ? (
            <button className="btn accent" type="button" onClick={() => void fund(row.id)}>Fund this milestone</button>
          ) : null}
        </article>
      ))}
      {status ? <p className="notice">{status}</p> : null}
    </section>
  );
}
