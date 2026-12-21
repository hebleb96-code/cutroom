"use client";

import { useState } from "react";

export function PreviewCheckout({ plan }: { plan: string }) {
  const [status, setStatus] = useState("");
  async function confirm() {
    const res = await fetch("/api/billing/preview", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan }) });
    const data = await res.json();
    setStatus(res.ok ? `Session upgraded to ${data.plan}. Connects: ${data.connects}.` : data.error || "Could not update session.");
  }
  return (
    <div className="ticket">
      <p className="preview-note">Preview mode</p>
      <p className="spec">{({
        brand_starter: "Brand Starter",
        brand_studio: "Brand Studio",
        supply_pro: "Supply Pro",
        verified_factory: "Verified Factory",
        connects_20: "20 Proposal Connects",
        connects_50: "50 Proposal Connects",
      } as Record<string, string>)[plan] || "No plan selected"}</p>
      <button className="btn accent" type="button" onClick={confirm}>Confirm preview purchase</button>
      {status ? <p>{status}</p> : null}
      <p><a className="text-link" href="/pricing">Back to pricing</a></p>
    </div>
  );
}
