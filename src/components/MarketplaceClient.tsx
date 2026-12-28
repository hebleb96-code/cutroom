"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PhotoStrip } from "@/components/PhotoStrip";
import { telHref } from "@/lib/phone";
import { httpUrl } from "@/lib/public-json";
import { EDITORIAL } from "@/lib/media";
import {
  APPAREL,
  BADGES,
  FABRIC_PLACES,
  FABRIC_USES,
  FIBERS,
  LEAD_TIMES,
  MAKER_PLACES,
  MOQ_BANDS,
  STAGES,
  STORE_TYPES,
  badgeMatch,
  capabilityLabels,
  fiberMatch,
  isFabricSupplier,
  isManufacturer,
  leadMatch,
  moqBand,
  placeMatch,
  priceValue,
  storeMatch,
  supplierBlob,
  useMatch,
} from "@/lib/sourcing";
import type { Supplier } from "@/lib/types";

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

function addressOf(supplier: Supplier) {
  const location = supplier.location?.trim();
  if (!location || /see website|unspecified|not published/i.test(location)) return "Address not published";
  return supplier.country && supplier.country !== "Unspecified" && !location.toLowerCase().includes(supplier.country.toLowerCase())
    ? `${location} · ${supplier.country}`
    : location;
}

export function MarketplaceClient({
  initial,
  suppliers,
  fabrics,
  trims,
  galleries,
}: {
  initial: Record<string, string | undefined>;
  suppliers: Supplier[];
  fabrics: FabricRow[];
  trims: TrimRow[];
  galleries: Record<string, string[]>;
}) {
  const startTab = initial.tab === "manufacturers" || initial.section === "manufacturers" ? "manufacturers" : "fabrics";
  const [tab, setTab] = useState<"fabrics" | "manufacturers">(startTab);
  const [fabricView, setFabricView] = useState<"suppliers" | "cloth" | "trims">(initial.tab === "trims" ? "trims" : initial.tab === "swatches" || initial.tab === "cloth" ? "cloth" : "suppliers");
  const [q, setQ] = useState(initial.q ?? "");
  const [fiber, setFiber] = useState("all");
  const [use, setUse] = useState("all");
  const [place, setPlace] = useState("all");
  const [store, setStore] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [swatchOnly, setSwatchOnly] = useState(false);
  const [stage, setStage] = useState(initial.role && STAGES.some(([role]) => role === initial.role) ? initial.role : "all");
  const [apparel, setApparel] = useState("all");
  const [moq, setMoq] = useState("all");
  const [makerPlace, setMakerPlace] = useState("all");
  const [lead, setLead] = useState("all");
  const [badge, setBadge] = useState("all");
  const [sheet, setSheet] = useState(false);

  const fabricSuppliers = useMemo(() => suppliers.filter((supplier) => {
    if (!isFabricSupplier(supplier)) return false;
    const blob = supplierBlob(supplier);
    if (q && !blob.includes(q.trim().toLowerCase())) return false;
    if (!fiberMatch(blob, fiber)) return false;
    if (!useMatch(blob, use) && use !== "all") {
      const related = fabrics.some((fabric) => fabric.supplier_slug === supplier.slug && useMatch(`${fabric.name} ${fabric.fiber_hint}`, use));
      if (!related) return false;
    }
    if (!placeMatch(supplier, place)) return false;
    if (!storeMatch(supplier, store)) return false;
    if (swatchOnly && !(galleries[supplier.slug]?.length || /swatch|sample/.test(blob))) return false;
    const min = minPrice ? Number(minPrice) : null;
    const max = maxPrice ? Number(maxPrice) : null;
    if (min != null || max != null) {
      const prices = fabrics.filter((fabric) => fabric.supplier_slug === supplier.slug).map((fabric) => priceValue(fabric.price_snapshot)).filter((n): n is number => n != null);
      if (!prices.some((price) => (min == null || price >= min) && (max == null || price <= max))) return false;
    }
    return true;
  }), [suppliers, fabrics, galleries, q, fiber, use, place, store, swatchOnly, minPrice, maxPrice]);

  const cloth = useMemo(() => fabrics.filter((fabric) => {
    const supplier = suppliers.find((item) => item.slug === fabric.supplier_slug);
    const blob = `${fabric.name} ${fabric.fiber_hint} ${supplier ? supplierBlob(supplier) : fabric.supplier_host ?? ""}`.toLowerCase();
    if (q && !blob.includes(q.trim().toLowerCase())) return false;
    if (!fiberMatch(`${fabric.name} ${fabric.fiber_hint}`, fiber) && !(supplier && fiberMatch(supplierBlob(supplier), fiber))) return false;
    if (use !== "all" && !useMatch(blob, use)) return false;
    if (supplier && !placeMatch(supplier, place)) return false;
    if (supplier && !storeMatch(supplier, store)) return false;
    if (swatchOnly && !fabric.swatch && !/sample|swatch/i.test(fabric.price_snapshot ?? "")) return false;
    const price = priceValue(fabric.price_snapshot);
    if (minPrice && (price == null || price < Number(minPrice))) return false;
    if (maxPrice && (price == null || price > Number(maxPrice))) return false;
    return true;
  }), [fabrics, suppliers, q, fiber, use, place, store, swatchOnly, minPrice, maxPrice]);

  const makers = useMemo(() => suppliers.filter((supplier) => {
    if (!isManufacturer(supplier)) return false;
    const blob = supplierBlob(supplier);
    if (q && !blob.includes(q.trim().toLowerCase())) return false;
    if (stage !== "all" && supplier.role !== stage && !supplier.roles.includes(stage as Supplier["role"])) return false;
    if (apparel !== "all" && !useMatch(blob, apparel)) return false;
    if (moq !== "all" && moqBand(supplier.moq) !== moq) return false;
    if (!placeMatch(supplier, makerPlace)) return false;
    if (!leadMatch(supplier, lead)) return false;
    if (!badgeMatch(supplier, badge)) return false;
    return true;
  }), [suppliers, q, stage, apparel, moq, makerPlace, lead, badge]);

  const fabricFilters = (
    <>
      <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a mill, cloth, or city" aria-label="Search fabrics" />
      <label className="filter-label">Fiber / Material
        <select value={fiber} onChange={(e) => setFiber(e.target.value)}>
          <option value="all">Any fiber</option>
          {FIBERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Project / Garment Use
        <select value={use} onChange={(e) => setUse(e.target.value)}>
          <option value="all">Any use</option>
          {FABRIC_USES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Location
        <select value={place} onChange={(e) => setPlace(e.target.value)}>
          <option value="all">Any location</option>
          {FABRIC_PLACES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Store type
        <select value={store} onChange={(e) => setStore(e.target.value)}>
          <option value="all">Any store type</option>
          {STORE_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <div className="price-range">
        <label className="filter-label">Min $/yd<input inputMode="decimal" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} /></label>
        <label className="filter-label">Max $/yd<input inputMode="decimal" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} /></label>
      </div>
      <label className="check-line"><input type="checkbox" checked={swatchOnly} onChange={(e) => setSwatchOnly(e.target.checked)} /> Swatch available</label>
    </>
  );

  const makerFilters = (
    <>
      <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a factory, city, or capability" aria-label="Search manufacturers" />
      <label className="filter-label">Production Stage
        <select value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="all">Any stage</option>
          {STAGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Apparel Category
        <select value={apparel} onChange={(e) => setApparel(e.target.value)}>
          <option value="all">Any category</option>
          {APPAREL.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">MOQ
        <select value={moq} onChange={(e) => setMoq(e.target.value)}>
          <option value="all">Any minimum</option>
          {MOQ_BANDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Location
        <select value={makerPlace} onChange={(e) => setMakerPlace(e.target.value)}>
          <option value="all">Any location</option>
          {MAKER_PLACES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Lead Time
        <select value={lead} onChange={(e) => setLead(e.target.value)}>
          <option value="all">Any lead time</option>
          {LEAD_TIMES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Certifications
        <select value={badge} onChange={(e) => setBadge(e.target.value)}>
          <option value="all">Any badge</option>
          {BADGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </>
  );

  const filters = tab === "fabrics" ? fabricFilters : makerFilters;
  const count = tab === "manufacturers" ? makers.length : fabricView === "cloth" ? cloth.length : fabricView === "trims" ? trims.length : fabricSuppliers.length;

  return (
    <div>
      <div className="section-tabs" role="tablist" aria-label="Marketplace sections">
        <button className={`section-tab ${tab === "fabrics" ? "on" : ""}`} type="button" onClick={() => setTab("fabrics")}>Fabrics</button>
        <button className={`section-tab ${tab === "manufacturers" ? "on" : ""}`} type="button" onClick={() => setTab("manufacturers")}>Manufacturers</button>
        <Link className="pill" href="/advisor">Fabric advisor</Link>
        <Link className="pill" href="/jobs">Post a project</Link>
      </div>

      {tab === "manufacturers" ? (
        <ol className="workflow">
          <li><span className="spec">1</span> Publish your project brief</li>
          <li><span className="spec">2</span> Compare quotes</li>
          <li><span className="spec">3</span> Connect with verified partners</li>
        </ol>
      ) : (
        <div className="pills" style={{ margin: "8px 0 4px" }}>
          {([["suppliers", "Fabric suppliers"], ["cloth", "Cloth"], ["trims", "Trims"]] as const).map(([id, label]) => (
            <button key={id} className={`pill ${fabricView === id ? "on" : ""}`} type="button" onClick={() => setFabricView(id)}>{label}</button>
          ))}
        </div>
      )}

      <div className="sourcing">
        <aside className="filter-rail desktop-filters">{filters}</aside>
        <div>
          <div className="filter-bar">
            <button className="pill mobile-filter" type="button" onClick={() => setSheet(true)}>Filters</button>
          </div>
          <p className="quiet"><span className="spec">{count}</span> {tab === "manufacturers" ? "manufacturers" : fabricView === "cloth" ? "cloths" : fabricView === "trims" ? "trims" : "fabric suppliers"}</p>

          {tab === "fabrics" && fabricView === "suppliers" ? (
            fabricSuppliers.length === 0 ? <div className="notice">No fabric suppliers match these filters.</div> : (
              <div className="listing-grid">
                {fabricSuppliers.map((supplier) => {
                  const site = httpUrl(supplier.website);
                  return (
                    <article className="source-card" key={supplier.slug}>
                      <PhotoStrip shots={supplier.photos?.length ? supplier.photos : (galleries[supplier.slug] ?? [EDITORIAL.bolts])} label={`${supplier.name} fabric examples`} />
                      <p className="meta"><i />{supplier.verification === "verified_direct" ? "Verified direct" : "Fabric source"}</p>
                      <h3><Link href={`/marketplace/${supplier.slug}`}>{supplier.name}</Link></h3>
                      <p className="small">{supplier.specialties.join(" · ") || "Specialties on the supplier page"}</p>
                      <p className="small muted">{addressOf(supplier)}</p>
                      <p className="small">{supplier.phone ? <a className="text-link" href={telHref(supplier.phone)}>{supplier.phone}</a> : "Phone not published"}</p>
                      {site ? <a className="text-link" href={site} target="_blank" rel="noopener noreferrer">{site}</a> : <p className="small muted">Website not published</p>}
                    </article>
                  );
                })}
              </div>
            )
          ) : null}

          {tab === "fabrics" && fabricView === "cloth" ? (
            cloth.length === 0 ? <div className="notice">No cloth matches these filters.</div> : (
              <div className="masonry">
                {cloth.map((fabric) => (
                  <article key={fabric.id}>
                    <img src={fabric.swatch ?? EDITORIAL.bolts} alt="" loading="lazy" />
                    <h3 className="display" style={{ fontSize: 24, margin: "10px 0 4px" }}>{fabric.name}</h3>
                    <p className="spec small">{fabric.fiber_hint}{fabric.price_snapshot ? ` · ${fabric.price_snapshot}` : ""}</p>
                    <div className="row-actions" style={{ marginTop: 8 }}>
                      {fabric.supplier_slug ? <Link className="btn ghost" href={`/marketplace/${fabric.supplier_slug}`}>Supplier</Link> : null}
                      <a className="text-link" href={fabric.url} target="_blank" rel="noopener noreferrer">Shop link</a>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : null}

          {tab === "fabrics" && fabricView === "trims" ? (
            <div className="listing-grid">
              {trims.filter((trim) => !q || `${trim.name} ${trim.category}`.toLowerCase().includes(q.trim().toLowerCase())).map((trim) => (
                <article className="listing" key={trim.id}>
                  <div className="media"><img src={EDITORIAL.trims} alt="" /></div>
                  <div>
                    <p className="meta"><i />Trim</p>
                    <h3>{trim.name}</h3>
                    <p className="small muted">{trim.category}</p>
                    <a className="text-link" href={trim.url} target="_blank" rel="noopener noreferrer">Shop link</a>
                  </div>
                </article>
              ))}
            </div>
          ) : null}

          {tab === "manufacturers" ? (
            makers.length === 0 ? <div className="notice">No manufacturers match these filters. <Link className="text-link" href="/jobs">Post a project brief</Link>.</div> : (
              <div className="listing-grid">
                {makers.map((supplier) => {
                  const site = httpUrl(supplier.website);
                  return (
                    <article className="source-card maker-card" key={supplier.slug}>
                      <div className="media"><img src={(galleries[supplier.slug] ?? [EDITORIAL.sewing])[0]} alt="" /></div>
                      <div className="cap-pills">{capabilityLabels(supplier).map((label) => <span key={label}>{label}</span>)}</div>
                      <h3><Link href={`/marketplace/${supplier.slug}`}>{supplier.name}</Link></h3>
                      <p className="small muted">{addressOf(supplier)}</p>
                      <p className="spec small">MOQ {supplier.moq}</p>
                      <p className="small">Lead time {supplier.leadTime}</p>
                      <p className="small">{supplier.phone ? `Phone ${supplier.phone}` : "Phone not published"}</p>
                      {site ? <a className="text-link" href={site} target="_blank" rel="noopener noreferrer">Website</a> : <p className="small muted">Website not published</p>}
                      <div className="row-actions" style={{ marginTop: 10 }}>
                        <Link className="btn accent" href={`/jobs?partner=${encodeURIComponent(supplier.slug)}`}>Request Quote / Invite to Project</Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : null}
        </div>
      </div>

      <div className={`sheet-backdrop ${sheet ? "open" : ""}`} onClick={() => setSheet(false)} />
      <div className={`filter-sheet ${sheet ? "open" : ""}`} role="dialog" aria-label="Filters">
        <div className="filter-rail">{filters}</div>
        <button className="btn" type="button" onClick={() => setSheet(false)}>Show {count} results</button>
      </div>
    </div>
  );
}
