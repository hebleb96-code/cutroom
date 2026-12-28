"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PRESETS } from "@/lib/garment";

const STAGES = ["Concept", "Sourcing", "Sample", "Bulk"];
const QTY = ["80", "150", "300"];

export function JobTicket({ initial = PRESETS[0].brief }: { initial?: string }) {
  const router = useRouter();
  const [brief, setBrief] = useState(initial);
  const [stage, setStage] = useState("Concept");
  const [qty, setQty] = useState("300");
  const preset = PRESETS.find((item) => item.brief === brief) ?? PRESETS[0];

  function composed() {
    const base = brief.replace(/\b\d+\s*units\b/i, `${qty} units`);
    const withQty = /\bunits\b/i.test(base) ? base : `${base}, ${qty} units`;
    return `${stage} stage. ${withQty}`;
  }

  return (
    <form
      className="spec-card"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/studio?brief=${encodeURIComponent(composed())}`);
      }}
    >
      <div className="spec-lab"><span className="spec">01 / STAGE</span></div>
      <div className="spec-val">
        <div className="chips">
          {STAGES.map((item) => (
            <button key={item} className={`chip ${stage === item ? "on" : ""}`} type="button" onClick={() => setStage(item)}>{item}</button>
          ))}
        </div>
      </div>
      <div className="spec-lab"><span className="spec">02 / CATEGORY</span></div>
      <div className="spec-val">
        <div className="chips">
          {PRESETS.slice(0, 4).map((item) => (
            <button key={item.id} className={`chip ${preset.id === item.id ? "on" : ""}`} type="button" onClick={() => setBrief(item.brief)}>{item.label}</button>
          ))}
        </div>
      </div>
      <div className="spec-lab"><span className="spec">03 / QTY</span></div>
      <div className="spec-val">
        <div className="chips">
          {QTY.map((item) => (
            <button key={item} className={`chip ${qty === item ? "on" : ""}`} type="button" onClick={() => setQty(item)}>{item} units</button>
          ))}
        </div>
      </div>
      <div className="spec-lab"><span className="spec">04 / NOTE</span></div>
      <div className="spec-val">
        <label className="sr-only" htmlFor="job-brief">Garment note</label>
        <textarea id="job-brief" className="note" value={brief} onChange={(e) => setBrief(e.target.value)} />
        <div className="row-actions" style={{ marginTop: 16 }}>
          <button className="btn accent" type="submit">Open in the studio</button>
          <a className="btn ghost" href="/marketplace">Browse the directory</a>
        </div>
      </div>
    </form>
  );
}
