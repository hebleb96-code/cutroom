"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PillSelect } from "@/components/PillSelect";
import { placeLine, priceBand, retailerName, specialtyLine, standingLine } from "@/lib/copy";
import { EDITORIAL, editorialForListing, swatchesForSupplier } from "@/lib/media";
import { ROLES, type RoleId, type Supplier } from "@/lib/types";

type FabricRow = {
  id: string;
  name: string;
  url: string;
  price_snapshot: string | null;
  fiber_hint: string;
  archive: boolean;
  supplier_slug: string | null;
  supplier_host: string | null;
  swatch: string | null;
};
type TrimRow = { id: string; name: string; url: string; category: string; supplier_slug: string | null };

const SPECIALTIES = ["Hoodies", "Denim", "Activewear", "Silk", "Deadstock", "Knits", "Tailoring", "Small batch"];

function matches(s: Supplier, filters: { q: string; role: string; country: string; verification: string; moq: string; specialty: string }) {
  if (filters.role !== "all" && !s.roles.includes(filters.role as RoleId) && s.role !== filters.role) return false;
  if (filters.country !== "all" && s.country !== filters.country) return false;
  if (filters.verification !== "all" && s.verification !== filters.verification) return false;
  if (filters.specialty !== "all") {
    const blob = `${s.specialties.join(" ")} ${s.categories.join(" ")} ${s.description}`.toLowerCase();
    if (!blob.includes(filters.specialty.toLowerCase())) return false;
  }
  if (filters.moq !== "all") {
    const blob = s.moq.toLowerCase();
    if (filters.moq === "low" && !/(no minimum|low|12|25|50|yard|small)/.test(blob)) return false;
    if (filters.moq === "ask" && !/(ask|not published|confirm)/.test(blob)) return false;
  }
  const needle = filters.q.trim().toLowerCase();
  if (needle) {
    const blob = `${s.name} ${s.location} ${s.country} ${s.description} ${s.specialties.join(" ")} ${s.categories.join(" ")}`.toLowerCase();
    if (!blob.includes(needle)) return false;
  }
  return true;
}

function SupplierMedia({ supplier }: { supplier: Supplier }) {
  const shots = swatchesForSupplier(supplier.slug);
  if (shots.length > 1) {
    return (
      <div className="media collage">
        <img src={shots[0]} alt="" />
        <img src={shots[1]} alt="" />
      </div>
    );
  }
  return (
    <div className="media">
      <img src={shots[0] ?? editorialForListing(supplier.role, supplier.categories)} alt="" />
    </div>
  );
}

export function MarketplaceClient({
  initial,
  suppliers,
  countries,
  fabrics,
  trims,
}: {
  initial: Record<string, string | undefined>;
  suppliers: Supplier[];
  countries: string[];
  fabrics: FabricRow[];
  trims: TrimRow[];
}) {
  const startTab = initial.tab === "fabrics" || initial.tab === "trims" || initial.tab === "swatches" ? initial.tab : "directory";
  const [tab, setTab] = useState<"directory" | "fabrics" | "trims" | "swatches">(startTab);
  const [q, setQ] = useState(initial.q ?? "");
  const [role, setRole] = useState(initial.role ?? "all");
  const [country, setCountry] = useState(initial.country ?? "all");
  const [verification, setVerification] = useState(initial.verification ?? "all");
  const [moq, setMoq] = useState(initial.moq ?? "all");
  const [specialty, setSpecialty] = useState(initial.specialty ?? "all");
  const [sheet, setSheet] = useState(false);

  const shown = useMemo(
    () => suppliers.filter((s) => matches(s, { q, role, country, verification, moq, specialty })),
    [suppliers, q, role, country, verification, moq, specialty],
  );
  const photographed = fabrics.filter((f) => f.swatch);
  const [fiber, setFiber] = useState("all");
  const [retailer, setRetailer] = useState("all");
  const [price, setPrice] = useState("all");
  const fibers = [...new Set(photographed.map((item) => item.fiber_hint))].sort();
  const retailers = [...new Set(photographed.map((item) => retailerName(item.supplier_host)))].sort();
  const wall = photographed.filter((item) => {
    if (fiber !== "all" && item.fiber_hint !== fiber) return false;
    if (retailer !== "all" && retailerName(item.supplier_host) !== retailer) return false;
    if (price !== "all" && priceBand(item.price_snapshot) !== price) return false;
    return true;
  });
  const active = [
    role !== "all" ? { key: "role", label: ROLES.find((r) => r.id === role)?.label ?? role, clear: () => setRole("all") } : null,
    country !== "all" ? { key: "country", label: country, clear: () => setCountry("all") } : null,
    verification !== "all" ? { key: "verification", label: verification.replace("_", " "), clear: () => setVerification("all") } : null,
    moq !== "all" ? { key: "moq", label: moq === "low" ? "Low minimum" : "Ask supplier", clear: () => setMoq("all") } : null,
    specialty !== "all" ? { key: "specialty", label: specialty, clear: () => setSpecialty("all") } : null,
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  const filters = (
    <>
      <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a mill, city, or cloth" aria-label="Search the directory" />
      <PillSelect label="Role" value={role} onChange={setRole} options={[{ value: "all", label: "All roles" }, ...ROLES.map((r) => ({ value: r.id, label: r.label }))]} />
      <PillSelect label="Country" value={country} onChange={setCountry} options={[{ value: "all", label: "All countries" }, ...countries.map((c) => ({ value: c, label: c }))]} />
      <PillSelect
        label="Standing"
        value={verification}
        onChange={setVerification}
        options={[
          { value: "all", label: "Any standing" },
          { value: "verified_direct", label: "Verified direct" },
          { value: "public_registry", label: "Public listing" },
          { value: "unverified", label: "Unverified" },
        ]}
      />
      <PillSelect
        label="Minimum"
        value={moq}
        onChange={setMoq}
        options={[
          { value: "all", label: "Any minimum" },
          { value: "low", label: "Low or yardage" },
          { value: "ask", label: "Ask the house" },
        ]}
      />
      <PillSelect label="Specialty" value={specialty} onChange={setSpecialty} options={[{ value: "all", label: "Any specialty" }, ...SPECIALTIES.map((s) => ({ value: s, label: s }))]} />
    </>
  );

  return (
    <div>
      <div className="pills" style={{ marginBottom: 8 }}>
        {([
          ["directory", "Directory"],
          ["fabrics", "Fabrics"],
          ["trims", "Trims"],
          ["swatches", "Swatch wall"],
        ] as const).map(([id, label]) => (
          <button key={id} className={`pill ${tab === id ? "on" : ""}`} type="button" onClick={() => setTab(id)}>{label}</button>
        ))}
        <Link className="pill" href="/advisor">Ask the fabric advisor</Link>
        <Link className="pill" href="/list">List a studio</Link>
      </div>

      {tab === "directory" ? (
        <>
          <div className="filter-bar desktop-filters">{filters}</div>
          <div className="filter-bar">
            <button className="pill mobile-filter" type="button" onClick={() => setSheet(true)}>Filters</button>
          </div>
          {active.length ? (
            <div className="active-chips">
              {active.map((chip) => (
                <button key={chip.key} className="chip on" type="button" onClick={chip.clear}>{chip.label} ×</button>
              ))}
            </div>
          ) : null}
          <p className="quiet"><span className="spec">{shown.length}</span> listings</p>
          {shown.length === 0 ? (
            <div className="notice">No listings match these filters. <Link className="text-link" href="/list">List a studio</Link>.</div>
          ) : (
            <div className="listing-grid" style={{ marginTop: 16 }}>
              {shown.map((s) => (
                <Link className="listing" key={s.slug} href={`/marketplace/${s.slug}`}>
                  <SupplierMedia supplier={s} />
                  <div>
                    <p className="meta"><i />{standingLine(s.verification)}</p>
                    <h3>{s.name}</h3>
                    {placeLine(s) ? <p className="small muted">{placeLine(s)}</p> : null}
                    <p className="small">{specialtyLine(s)}</p>
                    <p className="spec small">MOQ {s.moq}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      ) : null}

      {tab === "fabrics" ? (
        <div className="masonry" style={{ marginTop: 18 }}>
          {fabrics.map((f) => (
            <article key={f.id}>
              <img src={f.swatch ?? EDITORIAL.bolts} alt="" loading="lazy" />
              <h3 className="display" style={{ fontSize: 24, margin: "10px 0 4px" }}>{f.name}</h3>
              <p className="spec small">{f.fiber_hint}{f.price_snapshot ? ` · ${f.price_snapshot}` : ""}{f.archive ? " · archive" : ""}</p>
              <div className="row-actions" style={{ marginTop: 8 }}>
                <Link className="btn ghost" href={`/studio?brief=${encodeURIComponent(`Use ${f.name} (${f.fiber_hint})`)}`}>Use in my tech pack</Link>
                <a className="text-link" href={f.url} target="_blank" rel="noopener noreferrer">Retailer</a>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {tab === "trims" ? (
        <div className="listing-grid" style={{ marginTop: 18 }}>
          {trims.map((t) => (
            <article className="listing" key={t.id}>
              <div className="media"><img src={EDITORIAL.trims} alt="" /></div>
              <div>
                <p className="meta"><i />Cloth Hunt trim</p>
                <h3>{t.name}</h3>
                <p className="small muted">{t.category}</p>
                <div className="row-actions" style={{ marginTop: 8 }}>
                  <Link className="btn ghost" href={`/studio?brief=${encodeURIComponent(`Specify ${t.name}`)}`}>Use in my tech pack</Link>
                  <a className="text-link" href={t.url} target="_blank" rel="noopener noreferrer">Retailer</a>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {tab === "swatches" ? (
        <>
          <div className="filter-bar">
            <PillSelect label="Cloth" value={fiber} onChange={setFiber} options={[{ value: "all", label: "All cloth" }, ...fibers.map((item) => ({ value: item, label: item }))]} />
            <PillSelect label="Retailer" value={retailer} onChange={setRetailer} options={[{ value: "all", label: "All retailers" }, ...retailers.map((item) => ({ value: item, label: item }))]} />
            <PillSelect label="Price" value={price} onChange={setPrice} options={[{ value: "all", label: "Any price" }, { value: "under-25", label: "Under $25" }, { value: "mid", label: "$25–$80" }, { value: "over-80", label: "Over $80" }, { value: "unpriced", label: "Price on request" }]} />
          </div>
          <p className="quiet"><span className="spec">{wall.length}</span> swatches</p>
          <div className="swatch-wall">
            {wall.map((f) => (
              <article key={f.id} id={f.id}>
                <img src={f.swatch!} alt="" />
                <h3>{f.name}</h3>
                <p>{retailerName(f.supplier_host)}</p>
                <p className="spec small">{f.fiber_hint}{f.price_snapshot ? ` · ${f.price_snapshot}` : ""}{f.archive ? " · archive" : ""}</p>
                <Link className="btn ghost" href={`/studio?brief=${encodeURIComponent(`Specify ${f.name} from ${retailerName(f.supplier_host)}. ${f.fiber_hint}.`)}`}>Use in my tech pack</Link>
              </article>
            ))}
          </div>
        </>
      ) : null}

      <div className={`sheet-backdrop ${sheet ? "open" : ""}`} onClick={() => setSheet(false)} />
      <div className={`filter-sheet ${sheet ? "open" : ""}`} role="dialog" aria-label="Filters">
        <div className="filter-bar">{filters}</div>
        <button className="btn" type="button" onClick={() => setSheet(false)}>Show {shown.length} listings</button>
      </div>
    </div>
  );
}
