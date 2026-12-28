"use client";

import { useState } from "react";

type Milestone = {
  id: string;
  stage: number;
  title: string;
  amount_cents: number;
  escrow_status: string;
  checklist: { item: string; done: boolean }[];
};

export function ProjectRoom({ projectId, milestones, canEdit = true }: { projectId: string; milestones: Milestone[]; canEdit?: boolean }) {
  const [rows, setRows] = useState(milestones);
  const [status, setStatus] = useState("");

  async function toggle(id: string, item: string) {
    const res = await fetch("/api/milestones", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId, id, action: "toggle", item }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus(data.error || "Could not update checklist");
      return;
    }
    setRows((current) => current.map((row) => row.id === id ? { ...row, checklist: data.checklist } : row));
  }

  async function update(id: string, action: "approve" | "hold") {
    const res = await fetch("/api/milestones", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId, id, action }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus(data.error || "Could not update milestone");
      return;
    }
    setRows((current) => current.map((row) => row.id === id ? { ...row, escrow_status: data.escrow_status } : row));
    setStatus(action === "approve" ? "Gate approved. No payment was marked funded or paid." : "Milestone held.");
  }

  return (
    <section>
      <h2>Milestone gates</h2>
      <p className="muted">Each gate stays held until its checklist is complete. Approving a gate records the checklist. It does not mark a payment as funded or paid.</p>
      {rows.map((row) => (
        <article key={row.id} style={{ marginBottom: 22 }}>
          <p className="spec small">Gate {row.stage} · {row.escrow_status}</p>
          <h3>{row.title}</h3>
          <p className="spec">${(row.amount_cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          <div>
            {row.checklist.map((item) => (
              <button
                key={item.item}
                className={`check-tile ${item.done ? "on" : ""}`}
                type="button"
                role="checkbox"
                aria-checked={item.done}
                onClick={() => { if (canEdit) toggle(row.id, item.item); }}
              >
                <span className="box" />
                {item.item}
              </button>
            ))}
          </div>
          {canEdit ? (
            <div className="row-actions" style={{ marginTop: 12 }}>
              <button className="btn accent" type="button" onClick={() => update(row.id, "approve")}>Approve gate</button>
              <button className="btn ghost" type="button" onClick={() => update(row.id, "hold")}>Keep held</button>
            </div>
          ) : null}
        </article>
      ))}
      {status ? <p>{status}</p> : null}
    </section>
  );
}
