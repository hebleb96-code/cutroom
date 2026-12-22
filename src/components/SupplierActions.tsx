"use client";

import { useState } from "react";

export function SupplierActions({ slug, name }: { slug: string; name: string }) {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");

  async function shortlist() {
    const res = await fetch("/api/shortlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug }) });
    setStatus(res.ok ? "Saved to your shortlist." : "Could not save shortlist.");
  }

  async function inquire(kind: "invite" | "quote") {
    const res = await fetch("/api/inquiries", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ slug, kind, message: message || `${kind === "quote" ? "Request quote" : "Invite to project"}: ${name}` }),
    });
    setStatus(res.ok ? "Request saved to this project desk." : "Could not save the request.");
  }

  return (
    <div className="ticket">
      <h2>Shortlist or request a quote</h2>
      <div className="field">
        <label htmlFor="note">Note to the desk</label>
        <textarea id="note" className="note" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
      </div>
      <div className="row-actions">
        <button className="btn ghost" type="button" onClick={shortlist}>Shortlist</button>
        <button className="btn accent" type="button" onClick={() => inquire("quote")}>Request quote</button>
        <button className="btn ghost" type="button" onClick={() => inquire("invite")}>Invite to project</button>
      </div>
      {status ? <p className="small">{status}</p> : null}
    </div>
  );
}
