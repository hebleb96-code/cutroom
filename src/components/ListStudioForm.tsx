"use client";

import { useState } from "react";
import { PillSelect } from "@/components/PillSelect";
import { ROLES, type RoleId } from "@/lib/types";

export function ListStudioForm() {
  const [status, setStatus] = useState("");
  const [role, setRole] = useState<RoleId>(ROLES[0].id);
  async function onSubmit(formData: FormData) {
    const res = await fetch("/api/suppliers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...Object.fromEntries(formData.entries()), role }),
    });
    const data = await res.json();
    setStatus(res.ok ? `Listed as ${data.slug}.` : data.error || "Could not save listing.");
  }
  return (
    <form className="ticket" action={onSubmit} style={{ maxWidth: 640 }}>
      <div className="field"><label>Business name</label><input name="name" required maxLength={120} /></div>
      <p className="quiet">Role</p>
      <div style={{ marginBottom: 12 }}>
        <PillSelect label="Role" value={role} onChange={(value) => setRole(value as RoleId)} options={ROLES.map((item) => ({ value: item.id, label: item.label }))} />
      </div>
      <div className="field"><label>Location</label><input name="location" required maxLength={160} /></div>
      <div className="field"><label>Country</label><input name="country" required maxLength={80} /></div>
      <div className="field"><label>Website</label><input name="website" type="url" placeholder="https://" /></div>
      <div className="field"><label>MOQ</label><input name="moq" maxLength={120} /></div>
      <div className="field"><label>What you make</label><textarea className="note" name="description" required maxLength={1200} rows={5} /></div>
      <button className="btn accent" type="submit">Save listing</button>
      {status ? <p>{status}</p> : null}
    </form>
  );
}
