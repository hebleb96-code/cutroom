"use client";

import { useEffect, useState } from "react";
import { TechFlat } from "@/components/TechFlat";
import type { GarmentPlan } from "@/lib/garment";

export default function PrintPage() {
  const [plan, setPlan] = useState<GarmentPlan | null>(null);
  useEffect(() => {
    const raw = sessionStorage.getItem("cutroom_plan");
    if (raw) setPlan(JSON.parse(raw) as GarmentPlan);
  }, []);
  if (!plan) return <main className="wrap page"><p>Build a plan in the studio, then open this packet.</p></main>;
  return (
    <main className="wrap page">
      <p className="no-print"><button className="btn" type="button" onClick={() => window.print()}>Print or save PDF</button></p>
      <h1>{plan.title}</h1>
      <p>{plan.brief}</p>
      <p className="spec">{plan.quantity} units · {plan.gsm} gsm · waste {plan.wastePct}% · {plan.costs.recommended}</p>
      <div className="studio-grid">
        <TechFlat kind={plan.kind} side="front" />
        <TechFlat kind={plan.kind} side="back" />
      </div>
      <h2>Construction notes</h2>
      <ul>{plan.construction.map((note) => <li key={note}>{note}</li>)}</ul>
      <h2>BOM</h2>
      <table className="table">
        <thead><tr><th>Component</th><th>Spec</th><th>Run</th></tr></thead>
        <tbody>{plan.bom.map((line) => <tr key={line.component}><td>{line.component}</td><td>{line.spec}</td><td className="spec">{line.runQty} {line.unit}</td></tr>)}</tbody>
      </table>
      <h2>Job drafts</h2>
      {plan.rfqs.map((rfq) => <section key={rfq.title}><h3>{rfq.title}</h3><p>{rfq.body}</p></section>)}
    </main>
  );
}
