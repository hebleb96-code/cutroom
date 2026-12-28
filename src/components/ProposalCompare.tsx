"use client";

import { useEffect, useState } from "react";

export type Quote = {
  id: string;
  supplier_name: string;
  unit_price: string | null;
  sample_cost?: string | null;
  moq: string | null;
  bulk_lead_days: number | null;
  capabilities?: string | null;
  pitch: string | null;
  decision?: string | null;
};

function deliveryDate(days: number | null) {
  if (!days) return "Date not quoted";
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function isSample(quote: Quote) {
  return quote.id.startsWith("prop-") || /^sample\b/i.test(quote.supplier_name);
}

export function ProposalCompare({ jobId, title }: { jobId: string; title: string }) {
  const [quotes, setQuotes] = useState<Quote[]>([]);

  async function load() {
    const res = await fetch(`/api/proposals?jobId=${encodeURIComponent(jobId)}`);
    const data = await res.json();
    setQuotes(data.proposals ?? []);
  }

  useEffect(() => { void load(); }, [jobId]);

  async function decide(proposalId: string, state: string, current?: string | null) {
    const next = current === state ? "clear" : state;
    await fetch("/api/proposals/decision", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ proposalId, state: next }),
    });
    await load();
  }

  const samplesOnly = quotes.length > 0 && quotes.every(isSample);

  return (
    <section style={{ marginTop: 28 }}>
      <h2>Proposals for {title}</h2>
      {samplesOnly ? <p className="notice">Sample quotes. No live factory has bid on this brief yet.</p> : null}
      {quotes.length === 0 ? <p className="notice">No proposals yet. Sample quotes appear here when a demo brief is loaded.</p> : null}
      <div className="quote-grid">
        {quotes.map((quote) => (
          <article className="ticket" key={quote.id}>
            <p className="meta"><i />{isSample(quote) ? "Sample quote" : "Factory quote"}</p>
            <h3>{quote.supplier_name}</h3>
            <p className="estimate-line"><span>Unit price</span><span className="spec">{quote.unit_price || "Not quoted"}</span></p>
            <p className="estimate-line"><span>Sample cost</span><span className="spec">{quote.sample_cost || "Not quoted"}</span></p>
            <p className="estimate-line"><span>MOQ</span><span className="spec">{quote.moq || "Not quoted"}</span></p>
            <p className="estimate-line"><span>Estimated delivery</span><span className="spec">{deliveryDate(quote.bulk_lead_days)}</span></p>
            <p className="small">{quote.capabilities || quote.pitch || "Capabilities not listed"}</p>
            <div className="row-actions" style={{ marginTop: 10 }}>
              {(["accept", "shortlist", "decline"] as const).map((state) => (
                <button key={state} className={`pill ${quote.decision === state ? "on" : ""}`} type="button" aria-pressed={quote.decision === state} onClick={() => void decide(quote.id, state, quote.decision)}>
                  {state === "accept" ? "Accept" : state === "shortlist" ? "Shortlist" : "Decline"}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
