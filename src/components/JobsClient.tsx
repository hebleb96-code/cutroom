"use client";

import { useMemo, useState } from "react";
import { PillSelect } from "@/components/PillSelect";
import { ROLES, type RoleId } from "@/lib/types";

type Job = {
  id: string; title: string; stage: string; role_needed: string; garment_category: string; budget: string; moq: string; description: string; status: string;
};

type Proposal = {
  id: string; supplier_name: string; unit_price: string; project_quote: string; sample_lead_days: number; bulk_lead_days: number; moq: string; pitch: string;
};

export function JobsClient({ jobs, prefill }: { jobs: Job[]; prefill?: { title?: string; garment?: string; qty?: string; budget?: string; brief?: string; region?: string } }) {
  const [role, setRole] = useState("all");
  const [postRole, setPostRole] = useState<RoleId>(ROLES[0].id);
  const [selected, setSelected] = useState(jobs.find((j) => j.id === "job-tee-cmt")?.id ?? jobs[0]?.id ?? "");
  const selectedJob = jobs.find((j) => j.id === selected);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [flags, setFlags] = useState<string[]>([]);
  const [status, setStatus] = useState("");

  const visible = useMemo(() => jobs.filter((j) => role === "all" || j.role_needed === role), [jobs, role]);

  async function loadProposals(jobId: string) {
    setSelected(jobId);
    const res = await fetch(`/api/proposals?jobId=${encodeURIComponent(jobId)}`);
    const data = await res.json();
    setProposals(data.proposals ?? []);
    setFlags([]);
  }

  async function compare() {
    const res = await fetch("/api/proposals/compare", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: selected }) });
    const data = await res.json();
    setFlags(data.flags ?? []);
    setProposals(data.proposals ?? proposals);
  }

  return (
    <div>
      <form className="ticket" action={async (formData) => {
        const payload = Object.fromEntries(formData.entries());
        const res = await fetch("/api/jobs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, roleNeeded: postRole }) });
        setStatus(res.ok ? "Job posted." : "Could not post job.");
        if (res.ok) location.reload();
      }}>
        <h2>Post a job</h2>
        {prefill?.brief ? <p className="notice">This brief was filled from the cost estimator. The budget is an industry benchmark estimate, not a factory quote.</p> : null}
        <div className="studio-grid">
          <div className="field"><label>Title</label><input name="title" required defaultValue={prefill?.title ?? ""} /></div>
          <div className="field"><label>Stage</label><input name="stage" required placeholder="Sourcing, pattern, bulk" defaultValue={prefill?.brief ? "Bulk" : ""} /></div>
          <div className="field"><label>Garment</label><input name="garmentCategory" defaultValue={prefill?.garment ?? ""} /></div>
          <div className="field"><label>Budget</label><input name="budget" defaultValue={prefill?.budget ?? ""} /></div>
          <div className="field"><label>Target MOQ</label><input name="moq" defaultValue={prefill?.qty ?? ""} /></div>
          <div className="field"><label>Milestone schedule</label><input name="milestones" placeholder="PP approval, then bulk, then AQL" /></div>
        </div>
        <p className="quiet">Role needed</p>
        <div style={{ marginBottom: 12 }}>
          <PillSelect label="Role" value={postRole} onChange={(value) => setPostRole(value as RoleId)} options={ROLES.map((r) => ({ value: r.id, label: r.label }))} />
        </div>
        <div className="field"><label>Brief and tech pack notes</label><textarea className="note" name="description" rows={4} required defaultValue={prefill?.brief ?? ""} /></div>
        <button className="btn accent" type="submit">Post job</button>
        {status ? <p>{status}</p> : null}
      </form>

      <div className="filter-bar">
        <PillSelect label="Role" value={role} onChange={setRole} options={[{ value: "all", label: "All roles" }, ...ROLES.map((r) => ({ value: r.id, label: r.label }))]} />
      </div>

      {visible.map((job) => (
        <article className="job-row" key={job.id}>
          <div>
            <p className="spec small">{job.stage}</p>
            <p className="small muted">{ROLES.find((r) => r.id === job.role_needed)?.label ?? job.role_needed}</p>
          </div>
          <div>
            <h3>{job.title}</h3>
            <p>{job.description}</p>
            <p className="spec small">{job.budget} · MOQ {job.moq}</p>
            <button className="btn ghost" type="button" onClick={() => loadProposals(job.id)}>View proposals</button>
          </div>
        </article>
      ))}

      {selected ? (
        <section style={{ marginTop: 28 }}>
          <h2>Proposals for {selectedJob?.title ?? "this job"}</h2>
          <form className="studio-grid" action={async (formData) => {
            const payload = Object.fromEntries(formData.entries());
            const res = await fetch("/api/proposals", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, jobId: selected }) });
            setStatus(res.ok ? "Proposal submitted." : "Could not submit proposal.");
            if (res.ok) loadProposals(selected);
          }}>
            <div className="field"><label>Studio or factory name</label><input name="supplierName" required /></div>
            <div className="field"><label>Unit quote</label><input name="unitPrice" /></div>
            <div className="field"><label>Project quote</label><input name="projectQuote" /></div>
            <div className="field"><label>MOQ</label><input name="moq" /></div>
            <div className="field"><label>Sample lead days</label><input name="sampleLeadDays" type="number" /></div>
            <div className="field"><label>Bulk lead days</label><input name="bulkLeadDays" type="number" /></div>
            <div className="field" style={{ gridColumn: "1 / -1" }}><label>Pitch</label><textarea className="note" name="pitch" rows={3} required /></div>
            <button className="btn" type="submit">Submit proposal</button>
          </form>
          <button className="btn ghost" type="button" onClick={compare} style={{ marginTop: 12 }}>Compare bids</button>
          {flags.length ? <ul>{flags.map((flag) => <li key={flag}>{flag}</li>)}</ul> : null}
          <table className="table">
            <thead><tr><th>Supplier</th><th>Unit</th><th>MOQ</th><th>Sample / bulk days</th><th>Pitch</th></tr></thead>
            <tbody>
              {proposals.map((p) => (
                <tr key={p.id}>
                  <td>{p.supplier_name}</td>
                  <td className="mono">{p.unit_price}</td>
                  <td>{p.moq}</td>
                  <td className="mono">{p.sample_lead_days} / {p.bulk_lead_days}</td>
                  <td>{p.pitch}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}
