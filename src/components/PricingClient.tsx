"use client";

import { useState } from "react";

const BRAND_ROWS = [
  ["Studio planner", "Included", "Included", "Included"],
  ["Directory and shortlist", "Included", "Included", "Included"],
  ["Tech pack export", "—", "Included", "Included"],
  ["Bid comparison", "—", "Included", "Included"],
  ["Project rooms", "—", "Included", "Included"],
  ["Active projects", "—", "Standard", "Expanded"],
  ["Monthly", "$0", "$29", "$79"],
];

const SUPPLY_ROWS = [
  ["Public listing", "Included", "Included", "Included"],
  ["Proposals", "10 connects", "Unlimited", "Unlimited"],
  ["Profile placement", "Standard", "Stronger", "Factory"],
  ["Monthly", "$0", "$49", "$149"],
];

export function PricingClient({ plan: _plan, connects: _connects }: { preview?: boolean; missing?: string[]; plan?: string; connects?: number }) {
  const [status, setStatus] = useState("");

  async function checkout(planId: string) {
    if (planId === "free") {
      setStatus("The free plan is already open.");
      return;
    }
    const res = await fetch("/api/billing/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan: planId }) });
    const data = await res.json();
    if (data.url) {
      window.location.href = data.url;
      return;
    }
    setStatus(data.error || "Checkout is unavailable until Stripe confirms a payment. This browser stays on the free plan.");
  }

  async function portal() {
    const res = await fetch("/api/billing/portal", { method: "POST" });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
    else setStatus(data.message || "The billing portal is unavailable.");
  }

  return (
    <div>
      <h2>For brands</h2>
      <div className="ledger-wrap">
        <table className="ledger">
          <thead>
            <tr>
              <th />
              <th>Free</th>
              <th className="featured">Brand Starter</th>
              <th>Brand Studio</th>
            </tr>
          </thead>
          <tbody>
            {BRAND_ROWS.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, index) => <td key={`${row[0]}-${index}`} className={index === 2 ? "featured" : index === 0 ? "" : "spec"}>{cell}</td>)}
              </tr>
            ))}
            <tr>
              <td />
              <td><button className="btn ghost" type="button" onClick={() => checkout("free")}>Stay on Free</button></td>
              <td className="featured"><button className="btn paper" type="button" onClick={() => checkout("brand_starter")}>Choose Starter</button></td>
              <td><button className="btn" type="button" onClick={() => checkout("brand_studio")}>Choose Studio</button></td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 style={{ marginTop: 48 }}>For studios and factories</h2>
      <div className="ledger-wrap">
        <table className="ledger">
          <thead>
            <tr>
              <th />
              <th>Free Profile</th>
              <th className="featured">Supply Pro</th>
              <th>Verified Factory</th>
            </tr>
          </thead>
          <tbody>
            {SUPPLY_ROWS.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, index) => <td key={`${row[0]}-${index}`} className={index === 2 ? "featured" : index === 0 ? "" : "spec"}>{cell}</td>)}
              </tr>
            ))}
            <tr>
              <td />
              <td><button className="btn ghost" type="button" onClick={() => checkout("free")}>Stay on Free</button></td>
              <td className="featured"><button className="btn paper" type="button" onClick={() => checkout("supply_pro")}>Choose Pro</button></td>
              <td><button className="btn" type="button" onClick={() => checkout("verified_factory")}>Choose Factory</button></td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 style={{ marginTop: 48 }}>Proposal connects</h2>
      <div className="ledger-wrap">
        <table className="ledger">
          <tbody>
            <tr>
              <td>20 connects</td>
              <td className="spec">$9</td>
              <td><button className="btn ghost" type="button" onClick={() => checkout("connects_20")}>Buy 20</button></td>
            </tr>
            <tr>
              <td>50 connects</td>
              <td className="spec">$19</td>
              <td><button className="btn ghost" type="button" onClick={() => checkout("connects_50")}>Buy 50</button></td>
            </tr>
            <tr>
              <td>Digital freelance milestones</td>
              <td className="spec">5–8%</td>
              <td />
            </tr>
            <tr>
              <td>Sample and bulk milestones</td>
              <td className="spec">1.5–3%</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
      <p className="muted">Milestone approval is recorded here. Funds move on licensed rails when those are connected.</p>
      <button className="btn" type="button" onClick={portal}>Open billing portal</button>
      {status ? <p>{status}</p> : null}
    </div>
  );
}
