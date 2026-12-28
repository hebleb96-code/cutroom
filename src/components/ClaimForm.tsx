"use client";

import { useEffect, useState } from "react";

type Claim = {
  id: string;
  name: string;
  role: string;
  location: string;
  status: string;
};

const ROLES = [
  ["manufacturer", "Manufacturer"],
  ["fabric", "Fabric/Trim Store"],
  ["designer", "Designer"],
] as const;

export function ClaimForm() {
  const [role, setRole] = useState<(typeof ROLES)[number][0]>("manufacturer");
  const [status, setStatus] = useState("");
  const [claims, setClaims] = useState<Claim[]>([]);

  async function refresh() {
    const res = await fetch("/api/claims");
    const data = await res.json();
    setClaims(data.claims ?? []);
  }

  useEffect(() => { void refresh(); }, []);

  async function onSubmit(formData: FormData) {
    const res = await fetch("/api/claims", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...Object.fromEntries(formData.entries()), role }),
    });
    const data = await res.json();
    setStatus(res.ok ? data.message : data.error || "Could not save the claim.");
    if (res.ok) await refresh();
  }

  return (
    <div>
      <form className="ticket" action={onSubmit} style={{ maxWidth: 680 }}>
        <h2>Claim or import your profile</h2>
        <p className="small muted">About 60 seconds. Paste a website or directory URL. CutRoom stores the claim in this browser session and does not submit it to an outside directory.</p>
        <div className="field"><label htmlFor="claim-name">Business name</label><input id="claim-name" name="name" required maxLength={120} /></div>
        <div className="field"><label htmlFor="claim-url">Website or directory profile URL</label><input id="claim-url" name="profileUrl" placeholder="https://" /></div>
        <p className="quiet">Role</p>
        <div className="chips" style={{ marginBottom: 12 }}>
          {ROLES.map(([id, label]) => (
            <button key={id} className={`chip ${role === id ? "on" : ""}`} type="button" onClick={() => setRole(id)}>{label}</button>
          ))}
        </div>
        <div className="field"><label htmlFor="claim-location">Location</label><input id="claim-location" name="location" required maxLength={160} /></div>
        <div className="field"><label htmlFor="claim-phone">Phone</label><input id="claim-phone" name="phone" maxLength={40} /></div>
        <div className="field"><label htmlFor="claim-capabilities">Capabilities or categories</label><input id="claim-capabilities" name="capabilities" maxLength={400} /></div>
        <div className="field"><label htmlFor="claim-moq">MOQ</label><input id="claim-moq" name="moq" maxLength={80} /></div>
        <button className="btn accent" type="submit">Join the verified queue</button>
        {status ? <p className="notice">{status}</p> : null}
      </form>
      {claims.length ? (
        <section style={{ marginTop: 24 }}>
          <h2>Your queued claims</h2>
          {claims.map((claim) => (
            <p key={claim.id} className="small">{claim.name} · {claim.role} · {claim.location} · {claim.status}</p>
          ))}
        </section>
      ) : null}
    </div>
  );
}
