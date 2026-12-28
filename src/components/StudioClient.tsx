"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TechFlat } from "@/components/TechFlat";
import { PRESETS, type GarmentPlan } from "@/lib/garment";
import { bomVisual } from "@/lib/media";

function BomThumb({ component, kind }: { component: string; kind: string }) {
  const visual = bomVisual(component, kind);
  const cloth = visual.src.includes("/swatches/");
  const zoom = cloth ? 1.4 : 7;
  const parts = visual.position.split(/\s+/);
  const axis = (value: string | undefined) => {
    if (!value || value === "center") return 0.5;
    if (value.endsWith("%")) return Number.parseFloat(value) / 100;
    return 0.5;
  };
  const x = axis(parts[0]);
  const y = axis(parts[1] ?? parts[0]);
  const size = Math.round(56 * zoom);
  return (
    <span className="bom-crop">
      <img src={visual.src} alt="" style={{ width: size, height: size, left: 28 - x * size, top: 28 - y * size }} />
    </span>
  );
}

export function StudioClient({ initialBrief }: { initialBrief: string }) {
  const [brief, setBrief] = useState(initialBrief || PRESETS[0].brief);
  const [wastePct, setWastePct] = useState(12);
  const [path, setPath] = useState<"auto" | "CMT" | "FPP">("auto");
  const [retailPrice, setRetailPrice] = useState(128);
  const [plan, setPlan] = useState<GarmentPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [posted, setPosted] = useState("");
  const [costPath, setCostPath] = useState<"CMT" | "FPP">("CMT");
  const [more, setMore] = useState(false);

  async function run() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/studio/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ brief, wastePct, path, retailPrice }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not build the plan");
      setPlan(data.plan);
      setCostPath(data.plan.costs.recommended);
      sessionStorage.setItem("cutroom_plan", JSON.stringify(data.plan));
      requestAnimationFrame(() => document.getElementById("tech-pack")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not build the plan");
    } finally {
      setBusy(false);
    }
  }

  const cost = useMemo(() => {
    if (!plan) return null;
    return costPath === "CMT" ? plan.costs.cmt : plan.costs.fpp;
  }, [plan, costPath]);

  function download(filename: string, content: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function postRfq(rfq: GarmentPlan["rfqs"][number]) {
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: rfq.title,
        stage: rfq.stage,
        roleNeeded: rfq.role,
        garmentCategory: plan?.kind ?? "",
        budget: rfq.budget,
        moq: rfq.moq,
        description: rfq.body,
        milestones: "Sample approval, then bulk, then AQL",
      }),
    });
    setPosted(res.ok ? `Posted ${rfq.title}.` : "Could not post that job.");
  }

  const segments = cost
    ? [
        { key: "fabric", label: "Fabric", value: cost.fabricCost + cost.trimCost, className: "seg-fabric" },
        { key: "make", label: "Make", value: cost.makeCost, className: "seg-make" },
        { key: "finish", label: "Finish", value: cost.finishCost, className: "seg-finish" },
        { key: "freight", label: "Freight and duty", value: cost.freightDuty, className: "seg-freight" },
      ]
    : [];
  const segmentTotal = segments.reduce((sum, s) => sum + s.value, 0) || 1;

  return (
    <div>
      <p className="quiet" style={{ marginBottom: 12 }}><Link className="text-link" href="/advisor">Ask the fabric advisor before you lock the cloth</Link></p>
      <div className="ticket">
        <div className="chips" style={{ marginBottom: 12 }}>
          {PRESETS.map((preset) => (
            <button key={preset.id} className={`chip ${brief === preset.brief ? "on" : ""}`} type="button" onClick={() => setBrief(preset.brief)}>{preset.label}</button>
          ))}
        </div>
        <label className="quiet" htmlFor="studio-brief">Garment brief</label>
        <textarea id="studio-brief" className="note" rows={4} value={brief} onChange={(e) => setBrief(e.target.value)} />
        <div className="studio-grid" style={{ marginTop: 14 }}>
          <div className="field"><label htmlFor="waste">Waste allowance %</label><input id="waste" type="number" value={wastePct} onChange={(e) => setWastePct(Number(e.target.value))} /></div>
          <div className="field"><label htmlFor="retail">Target retail price</label><input id="retail" type="number" value={retailPrice} onChange={(e) => setRetailPrice(Number(e.target.value))} /></div>
        </div>
        <div className="chips" style={{ marginBottom: 14 }}>
          {([
            ["auto", "Recommend a path"],
            ["CMT", "CMT"],
            ["FPP", "Full package"],
          ] as const).map(([id, label]) => (
            <button key={id} className={`chip ${path === id ? "on" : ""}`} type="button" onClick={() => setPath(id)}>{label}</button>
          ))}
        </div>
        <button className="btn accent" type="button" onClick={run} disabled={busy}>{busy ? "Planning…" : "Build the tech pack"}</button>
        {error ? <p className="muted">{error}</p> : null}
      </div>

      {plan && cost ? (
        <div id="tech-pack" style={{ marginTop: 28 }}>
          <div className="action-grid no-print">
            <button className="btn ghost" type="button" onClick={() => window.open("/studio/print", "_blank")}>Printable tech pack</button>
            <button className="btn ghost" type="button" onClick={async () => {
              const res = await fetch("/api/studio/export", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan, format: "csv" }) });
              download("cutroom-bom.csv", await res.text(), "text/csv");
            }}>Download BOM CSV</button>
            <a className="btn" href="/jobs">Open the job board</a>
            <div className="popover">
              <button className="btn ghost" type="button" aria-expanded={more} onClick={() => setMore((open) => !open)}>More</button>
              {more ? (
                <div className="popover-panel">
                  <button type="button" onClick={() => { download("cutroom-tech-pack.json", JSON.stringify(plan, null, 2), "application/json"); setMore(false); }}>Download JSON</button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="studio-grid" style={{ marginTop: 28 }}>
            <div>
              <h2>{plan.title}</h2>
              <p className="spec">{plan.quantity} units · {plan.gsm} gsm · waste {plan.wastePct}% · {plan.timelineWeeks}</p>
              <div className="studio-grid" style={{ marginTop: 12 }}>
                <TechFlat kind={plan.kind} side="front" />
                <TechFlat kind={plan.kind} side="back" />
              </div>
            </div>
            <div>
              <h2>Points of measure</h2>
              <table className="table">
                <thead><tr><th>Point</th><th>Tolerance</th><th>Note</th></tr></thead>
                <tbody>{plan.pom.map((row) => <tr key={row.point}><td>{row.point}</td><td className="mono">{row.tolerance}</td><td>{row.note}</td></tr>)}</tbody>
              </table>
              <h2 style={{ marginTop: 28 }}>Construction</h2>
              <ul>{plan.construction.map((note) => <li key={note}>{note}</li>)}</ul>
            </div>
          </div>

          <h2 style={{ marginTop: 36 }}>Bill of materials</h2>
          {plan.bom.map((line) => (
            <div className="bom-row" key={line.component}>
              <BomThumb component={line.component} kind={plan.kind} />
              <div>
                <strong>{line.component}</strong>
                <div className="small muted">{line.spec}</div>
              </div>
              <div className="spec small">{line.perGarment} {line.unit} / garment</div>
              <div className="spec small">{line.runQty} {line.unit}</div>
            </div>
          ))}

          <h2 style={{ marginTop: 36 }}>Landed cost</h2>
          <div className="chips" style={{ margin: "12px 0" }}>
            <button className={`chip ${costPath === "CMT" ? "on" : ""}`} type="button" onClick={() => setCostPath("CMT")}>CMT</button>
            <button className={`chip ${costPath === "FPP" ? "on" : ""}`} type="button" onClick={() => setCostPath("FPP")}>Full package</button>
          </div>
          <p className="spec">Recommended {plan.costs.recommended}. {costPath} landed ${cost.landedUnit.toFixed(2)} / unit · run ${cost.landedRun.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · margin {cost.marginPct}% at ${cost.retailPrice}</p>
          <div className="cost-bar" aria-hidden="true">
            {segments.map((segment) => (
              <span key={segment.key} className={segment.className} style={{ width: `${(segment.value / segmentTotal) * 100}%` }} />
            ))}
          </div>
          <div className="cost-legend">
            {segments.map((segment) => (
              <span key={segment.key} className="spec small">{segment.label} ${segment.value.toFixed(2)}</span>
            ))}
          </div>
          <div className="studio-grid" style={{ marginTop: 18 }}>
            {[plan.costs.cmt, plan.costs.fpp].map((model) => (
              <div key={model.path}>
                <h3>{model.path}{plan.costs.recommended === model.path ? " · recommended" : ""}</h3>
                <p className="spec">${model.landedUnit.toFixed(2)} / unit</p>
                <p className="small muted">Fabric ${model.fabricCost.toFixed(2)} · make ${model.makeCost.toFixed(2)} · finish ${model.finishCost.toFixed(2)} · freight/duty ${model.freightDuty.toFixed(2)}</p>
              </div>
            ))}
          </div>

          <h2 style={{ marginTop: 36 }}>Ten-stage roadmap</h2>
          {plan.stages.map((stage) => (
            <article className="job-row" key={stage.n}>
              <p className="spec">{stage.time}</p>
              <div>
                <h3>{stage.name}</h3>
                <p>{stage.deliverable}</p>
                <p className="small muted">{stage.cost}. Watch for: {stage.fail}</p>
              </div>
            </article>
          ))}

          <h2 style={{ marginTop: 28 }}>Job drafts</h2>
          {posted ? <p>{posted}</p> : null}
          {plan.rfqs.map((rfq) => (
            <article className="job-row" key={rfq.title}>
              <p className="spec">{rfq.stage}</p>
              <div>
                <h3>{rfq.title}</h3>
                <p className="small">{rfq.body}</p>
                <button className="btn" type="button" onClick={() => postRfq(rfq)}>Post this job</button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
