"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PhotoStrip } from "@/components/PhotoStrip";
import { SaveButton } from "@/components/SaveButton";
import { telHref } from "@/lib/phone";
import { httpUrl } from "@/lib/public-json";
import { designerEstimateRange, manufacturerEstimateRange } from "@/lib/estimator";
import { EDITORIAL } from "@/lib/media";
import {
  APPAREL,
  BADGES,
  CLIENT_FIT,
  DESIGN_APPAREL,
  DESIGN_SPECIALTIES,
  ENGAGEMENTS,
  FABRIC_PLACES,
  FABRIC_USES,
  FIBERS,
  LEAD_TIMES,
  MAKER_COUNTRIES,
  MAKER_PLACES,
  MAKER_TIERS,
  MOQ_BANDS,
  SORTS,
  STAGES,
  STORE_TYPES,
  badgeMatch,
  capabilityLabels,
  clientFitMatch,
  designSpecialtyMatch,
  engagementMatch,
  fiberMatch,
  isDesigner,
  isFabricSupplier,
  isManufacturer,
  leadDays,
  leadMatch,
  makerCountryMatch,
  makerTierMatch,
  moqBand,
  pillList,
  placeMatch,
  priceValue,
  rateValue,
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
type Tab = "fabrics" | "manufacturers" | "designers";

function addressOf(supplier: Supplier) {
  const location = supplier.location?.trim();
  if (!location || /see website|unspecified|not published/i.test(location)) return "Address not published";
  return supplier.country && supplier.country !== "Unspecified" && !location.toLowerCase().includes(supplier.country.toLowerCase())
    ? `${location} · ${supplier.country}`
    : location;
}

function Pills({ items, label }: { items: string[]; label: string }) {
  const { shown, extra } = pillList(items);
  if (!shown.length) return null;
  return (
    <p className="pill-row"><span className="quiet">{label}</span> {shown.map((item) => <span key={item}>{item}</span>)}{extra ? <span>+{extra} more</span> : null}</p>
  );
}

function sortSuppliers(rows: Supplier[], sort: string) {
  const copy = [...rows];
  if (sort === "rate") copy.sort((a, b) => (rateValue(a) ?? 999999) - (rateValue(b) ?? 999999));
  else if (sort === "lead") copy.sort((a, b) => (leadDays(a) ?? 9999) - (leadDays(b) ?? 9999));
  else copy.sort((a, b) => Number(b.verification === "verified_direct") - Number(a.verification === "verified_direct") || a.name.localeCompare(b.name));
  return copy;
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
  const startTab: Tab = initial.tab === "manufacturers" || initial.section === "manufacturers" ? "manufacturers" : initial.tab === "designers" || initial.section === "designers" ? "designers" : "fabrics";
  const [tab, setTab] = useState<Tab>(startTab);
  const [fabricView, setFabricView] = useState<"suppliers" | "cloth" | "trims">(initial.tab === "trims" ? "trims" : initial.tab === "swatches" || initial.tab === "cloth" ? "cloth" : "suppliers");
  const [view, setView] = useState<"tiles" | "table">(initial.view === "table" ? "table" : "tiles");
  const [savedOnly, setSavedOnly] = useState(initial.saved === "1");
  const [saved, setSaved] = useState<string[]>([]);
  const [q, setQ] = useState(initial.q ?? "");
  const [fiber, setFiber] = useState("all");
  const [use, setUse] = useState("all");
  const [place, setPlace] = useState("all");
  const [store, setStore] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [swatchOnly, setSwatchOnly] = useState(false);
  const [vetted, setVetted] = useState(false);
  const [sort, setSort] = useState("featured");
  const [stage, setStage] = useState(initial.role && STAGES.some(([role]) => role === initial.role) ? initial.role : "all");
  const [apparel, setApparel] = useState("all");
  const [moq, setMoq] = useState("all");
  const [makerPlace, setMakerPlace] = useState("all");
  const [makerTier, setMakerTier] = useState("all");
  const [lead, setLead] = useState("all");
  const [badge, setBadge] = useState("all");
  const [designSpecialty, setDesignSpecialty] = useState("all");
  const [designApparel, setDesignApparel] = useState("all");
  const [engagement, setEngagement] = useState("all");
  const [clientFit, setClientFit] = useState("all");
  const [designPlace, setDesignPlace] = useState("all");
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    fetch("/api/shortlist").then((res) => res.json()).then((data: { slugs?: string[] }) => setSaved(data.slugs ?? [])).catch(() => undefined);
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    url.searchParams.set("view", view);
    if (savedOnly) url.searchParams.set("saved", "1");
    else url.searchParams.delete("saved");
    window.history.replaceState(null, "", url);
  }, [tab, view, savedOnly]);

  const hero = tab === "designers"
    ? { src: EDITORIAL.pattern, alt: "Pattern paper and a dress form in a design studio", title: "Designers", lede: "Fashion and apparel designers for tech packs, fit, print, and collection design. Sample profiles are marked as examples." }
    : tab === "manufacturers"
      ? { src: EDITORIAL.sewing, alt: "Sewing floor with industrial machines", title: "Manufacturers", lede: "Pattern rooms, sample rooms, cut-and-sew factories, and finishing partners. Publish a brief, compare quotes, then connect." }
      : { src: EDITORIAL.bolts, alt: "Rolled fabric bolts in a mill", title: "Fabrics", lede: "Fabric houses, trim sources, and cloth from the CutRoom catalog. Filter by fiber, use, price, and place." };

  const fabricSuppliers = useMemo(() => sortSuppliers(suppliers.filter((supplier) => {
    if (!isFabricSupplier(supplier)) return false;
    if (savedOnly && !saved.includes(supplier.slug)) return false;
    if (vetted && supplier.verification !== "verified_direct") return false;
    const blob = supplierBlob(supplier);
    if (q && !blob.includes(q.trim().toLowerCase())) return false;
    if (!fiberMatch(blob, fiber)) return false;
    if (!useMatch(blob, use) && use !== "all") {
      const related = fabrics.some((fabric) => fabric.supplier_slug === supplier.slug && useMatch(`${fabric.name} ${fabric.fiber_hint}`, use));
      if (!related) return false;
    }
    if (!placeMatch(supplier, place)) return false;
    if (!storeMatch(supplier, store)) return false;
    if (swatchOnly && !(supplier.photos?.length || galleries[supplier.slug]?.length || /swatch|sample/.test(blob))) return false;
    const min = minPrice ? Number(minPrice) : null;
    const max = maxPrice ? Number(maxPrice) : null;
    if (min != null || max != null) {
      const prices = fabrics.filter((fabric) => fabric.supplier_slug === supplier.slug).map((fabric) => priceValue(fabric.price_snapshot)).filter((n): n is number => n != null);
      if (!prices.some((price) => (min == null || price >= min) && (max == null || price <= max))) return false;
    }
    return true;
  }), sort), [suppliers, fabrics, galleries, q, fiber, use, place, store, swatchOnly, minPrice, maxPrice, vetted, sort, savedOnly, saved]);

  const cloth = useMemo(() => fabrics.filter((fabric) => {
    const supplier = suppliers.find((item) => item.slug === fabric.supplier_slug);
    const blob = `${fabric.name} ${fabric.fiber_hint} ${supplier ? supplierBlob(supplier) : fabric.supplier_host ?? ""}`.toLowerCase();
    if (q && !blob.includes(q.trim().toLowerCase())) return false;
    if (!fiberMatch(`${fabric.name} ${fabric.fiber_hint}`, fiber) && !(supplier && fiberMatch(supplierBlob(supplier), fiber))) return false;
    if (use !== "all" && !useMatch(blob, use)) return false;
    if (supplier && !placeMatch(supplier, place)) return false;
    if (supplier && !storeMatch(supplier, store)) return false;
    if (vetted && supplier && supplier.verification !== "verified_direct") return false;
    if (swatchOnly && !fabric.swatch && !/sample|swatch/i.test(fabric.price_snapshot ?? "")) return false;
    const price = priceValue(fabric.price_snapshot);
    if (minPrice && (price == null || price < Number(minPrice))) return false;
    if (maxPrice && (price == null || price > Number(maxPrice))) return false;
    return true;
  }), [fabrics, suppliers, q, fiber, use, place, store, swatchOnly, minPrice, maxPrice, vetted]);

  const makers = useMemo(() => sortSuppliers(suppliers.filter((supplier) => {
    if (!isManufacturer(supplier)) return false;
    if (savedOnly && !saved.includes(supplier.slug)) return false;
    if (vetted && supplier.verification !== "verified_direct") return false;
    const blob = supplierBlob(supplier);
    if (q && !blob.includes(q.trim().toLowerCase())) return false;
    if (stage !== "all" && supplier.role !== stage && !supplier.roles.includes(stage as Supplier["role"])) return false;
    if (apparel !== "all" && !useMatch(blob, apparel)) return false;
    if (moq !== "all" && moqBand(supplier.moq) !== moq) return false;
    if (!makerCountryMatch(supplier, makerPlace)) return false;
    if (!makerTierMatch(supplier, makerTier)) return false;
    if (!leadMatch(supplier, lead)) return false;
    if (!badgeMatch(supplier, badge)) return false;
    return true;
  }), sort), [suppliers, q, stage, apparel, moq, makerPlace, makerTier, lead, badge, vetted, sort, savedOnly, saved]);

  const designers = useMemo(() => sortSuppliers(suppliers.filter((supplier) => {
    if (!isDesigner(supplier)) return false;
    if (savedOnly && !saved.includes(supplier.slug)) return false;
    if (vetted && supplier.verification !== "verified_direct") return false;
    const blob = supplierBlob(supplier);
    if (q && !blob.includes(q.trim().toLowerCase())) return false;
    if (!designSpecialtyMatch(blob, designSpecialty)) return false;
    if (designApparel !== "all" && !useMatch(blob, designApparel)) return false;
    if (!engagementMatch(blob, engagement)) return false;
    if (!clientFitMatch(blob, clientFit)) return false;
    if (!placeMatch(supplier, designPlace)) return false;
    return true;
  }), sort), [suppliers, q, designSpecialty, designApparel, engagement, clientFit, designPlace, vetted, sort, savedOnly, saved]);

  const sharedFilters = (
    <>
      <label className="check-line"><input type="checkbox" checked={vetted} onChange={(e) => setVetted(e.target.checked)} /> Vetted</label>
      <label className="filter-label">Sort
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </>
  );

  const fabricFilters = (
    <>
      <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a mill, cloth, or city" aria-label="Search fabrics" />
      <label className="filter-label">Fiber / Material
        <select value={fiber} onChange={(e) => setFiber(e.target.value)}>
          <option value="all">Any fiber</option>
          {FIBERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Apparel Category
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
      {sharedFilters}
    </>
  );

  const makerFilters = (
    <>
      <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a factory, city, or capability" aria-label="Search manufacturers" />
      <label className="filter-label">Capability / Process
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
      <label className="filter-label">Country / Region
        <select value={makerPlace} onChange={(e) => setMakerPlace(e.target.value)}>
          <option value="all">Any country</option>
          {MAKER_COUNTRIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Manufacturing Tier
        <select value={makerTier} onChange={(e) => setMakerTier(e.target.value)}>
          <option value="all">Any tier</option>
          {MAKER_TIERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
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
      {sharedFilters}
    </>
  );

  const designerFilters = (
    <>
      <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a designer, city, or service" aria-label="Search designers" />
      <label className="filter-label">Design Specialty
        <select value={designSpecialty} onChange={(e) => setDesignSpecialty(e.target.value)}>
          <option value="all">Any specialty</option>
          {DESIGN_SPECIALTIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Apparel Category
        <select value={designApparel} onChange={(e) => setDesignApparel(e.target.value)}>
          <option value="all">Any category</option>
          {DESIGN_APPAREL.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Engagement / Pricing
        <select value={engagement} onChange={(e) => setEngagement(e.target.value)}>
          <option value="all">Any engagement</option>
          {ENGAGEMENTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Takes on
        <select value={clientFit} onChange={(e) => setClientFit(e.target.value)}>
          <option value="all">Any client fit</option>
          {CLIENT_FIT.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-label">Location
        <select value={designPlace} onChange={(e) => setDesignPlace(e.target.value)}>
          <option value="all">Any location</option>
          {MAKER_PLACES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {sharedFilters}
    </>
  );

  const filters = tab === "fabrics" ? fabricFilters : tab === "manufacturers" ? makerFilters : designerFilters;
  const count = tab === "manufacturers" ? makers.length : tab === "designers" ? designers.length : fabricView === "cloth" ? cloth.length : fabricView === "trims" ? trims.length : fabricSuppliers.length;

  function markSaved(slug: string, on: boolean) {
    setSaved((current) => on ? [...new Set([...current, slug])] : current.filter((item) => item !== slug));
  }

  return (
    <div>
      <section className="page-hero">
        <img src={hero.src} alt={hero.alt} />
        <div className="scrim" />
        <div className="wrap">
          <h1>{hero.title}</h1>
          <p className="lede">{hero.lede}</p>
        </div>
      </section>
      <div className="wrap page">
      <div className="section-tabs" role="tablist" aria-label="Marketplace sections">
        <button className={`section-tab ${tab === "fabrics" ? "on" : ""}`} type="button" onClick={() => setTab("fabrics")}>Fabrics</button>
        <button className={`section-tab ${tab === "manufacturers" ? "on" : ""}`} type="button" onClick={() => setTab("manufacturers")}>Manufacturers</button>
        <button className={`section-tab ${tab === "designers" ? "on" : ""}`} type="button" onClick={() => setTab("designers")}>Designers</button>
      </div>
      <div className="market-actions">
        <Link className="btn" href="/advisor">Ask AI to help</Link>
        <button className={`pill ${view === "tiles" ? "on" : ""}`} type="button" onClick={() => setView("tiles")}>Tiles</button>
        <button className={`pill ${view === "table" ? "on" : ""}`} type="button" onClick={() => setView("table")}>Table</button>
        <button className={`pill ${savedOnly ? "on" : ""}`} type="button" onClick={() => setSavedOnly((value) => !value)}>Saved</button>
        {tab === "fabrics" || tab === "manufacturers" ? <Link className="btn" href="/claim">List / Claim Your Factory</Link> : null}
      </div>

      {tab === "manufacturers" ? (
        <ol className="workflow">
          <li><span className="spec">1</span> Publish your project brief</li>
          <li><span className="spec">2</span> Compare quotes</li>
          <li><span className="spec">3</span> Connect with verified partners</li>
        </ol>
      ) : null}
      {tab === "fabrics" ? (
        <div className="pills" style={{ margin: "8px 0 4px" }}>
          {([["suppliers", "Fabric suppliers"], ["cloth", "Cloth"], ["trims", "Trims"]] as const).map(([id, label]) => (
            <button key={id} className={`pill ${fabricView === id ? "on" : ""}`} type="button" onClick={() => setFabricView(id)}>{label}</button>
          ))}
        </div>
      ) : null}

      <div className="sourcing">
        <aside className="filter-rail desktop-filters">{filters}</aside>
        <div>
          <div className="filter-bar">
            <button className="pill mobile-filter" type="button" onClick={() => setSheet(true)}>Filters</button>
          </div>
          <p className="quiet"><span className="spec">{count}</span> {tab === "manufacturers" ? "manufacturers" : tab === "designers" ? "designers" : fabricView === "cloth" ? "cloths" : fabricView === "trims" ? "trims" : "fabric suppliers"}</p>

          {tab === "fabrics" && fabricView === "suppliers" ? (
            view === "table" ? (
              <table className="market-table">
                <thead><tr><th>Store</th><th>Location</th><th>Phone</th><th>Website</th><th></th></tr></thead>
                <tbody>
                  {fabricSuppliers.map((supplier) => (
                    <tr key={supplier.slug}>
                      <td><Link href={`/marketplace/${supplier.slug}`}>{supplier.name}</Link>{supplier.verification === "verified_direct" ? " · Vetted" : ""}</td>
                      <td>{addressOf(supplier)}</td>
                      <td>{supplier.phone ? <a href={telHref(supplier.phone)}>{supplier.phone}</a> : "Not published"}</td>
                      <td>{supplier.website ? <a href={supplier.website} target="_blank" rel="noopener noreferrer">Website</a> : "Not published"}</td>
                      <td><SaveButton slug={supplier.slug} saved={saved.includes(supplier.slug)} onChange={(on) => markSaved(supplier.slug, on)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="listing-grid">
                {fabricSuppliers.map((supplier) => {
                  const site = httpUrl(supplier.website);
                  return (
                    <article className="source-card" key={supplier.slug}>
                      <PhotoStrip shots={supplier.photos?.length ? supplier.photos : (galleries[supplier.slug] ?? [EDITORIAL.bolts])} label={`${supplier.name} fabric examples`} />
                      <p className="meta"><i />{supplier.verification === "verified_direct" ? "Vetted" : "Fabric source"}</p>
                      <h3><Link href={`/marketplace/${supplier.slug}`}>{supplier.name}</Link></h3>
                      <p className="small muted">{addressOf(supplier)}</p>
                      <p className="small">{supplier.specialties[0] || "Fabric and trim source"}</p>
                      <Pills label="Stocks" items={supplier.specialties} />
                      <p className="small">{supplier.phone ? <a className="text-link" href={telHref(supplier.phone)}>{supplier.phone}</a> : "Phone not published"}</p>
                      {site ? <a className="text-link" href={site} target="_blank" rel="noopener noreferrer">{site}</a> : <p className="small muted">Website not published</p>}
                      <div className="row-actions" style={{ marginTop: 10 }}>
                        <Link className="btn ghost" href={`/marketplace/${supplier.slug}`}>View</Link>
                        <SaveButton slug={supplier.slug} saved={saved.includes(supplier.slug)} onChange={(on) => markSaved(supplier.slug, on)} />
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : null}

          {tab === "fabrics" && fabricView === "cloth" ? (
            <div className={view === "table" ? "" : "masonry"}>
              {view === "table" ? (
                <table className="market-table">
                  <thead><tr><th>Cloth</th><th>Fiber</th><th>Price</th><th></th></tr></thead>
                  <tbody>
                    {cloth.map((fabric) => (
                      <tr key={fabric.id}>
                        <td>{fabric.name}</td>
                        <td>{fabric.fiber_hint}</td>
                        <td>{fabric.price_snapshot ?? "Price on request"}</td>
                        <td><a href={fabric.url} target="_blank" rel="noopener noreferrer">Shop link</a></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : cloth.map((fabric) => (
                <article key={fabric.id}>
                  <img src={fabric.swatch ?? EDITORIAL.bolts} alt="" loading="lazy" />
                  <h3 className="display" style={{ fontSize: 24, margin: "10px 0 4px" }}>{fabric.name}</h3>
                  <p className="spec small">{fabric.fiber_hint}{fabric.price_snapshot ? ` · ${fabric.price_snapshot}` : ""}</p>
                  <div className="row-actions" style={{ marginTop: 8 }}>
                    {fabric.supplier_slug ? <Link className="btn ghost" href={`/marketplace/${fabric.supplier_slug}`}>View</Link> : null}
                    <a className="text-link" href={fabric.url} target="_blank" rel="noopener noreferrer">Shop link</a>
                  </div>
                </article>
              ))}
            </div>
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

          {tab === "manufacturers" && makers.length === 0 ? <div className="notice">No manufacturers match these filters. <Link className="text-link" href="/jobs">Post a project brief</Link>.</div> : null}
          {tab === "manufacturers" && makers.length > 0 ? (
            view === "table" ? (
              <table className="market-table">
                <thead><tr><th>Manufacturer</th><th>Location</th><th>MOQ</th><th>Lead time</th><th></th></tr></thead>
                <tbody>
                  {makers.map((supplier) => (
                    <tr key={supplier.slug}>
                      <td><Link href={`/marketplace/${supplier.slug}`}>{supplier.name}</Link></td>
                      <td>{addressOf(supplier)}</td>
                      <td>{supplier.moq}</td>
                      <td>{supplier.leadTime}</td>
                      <td><SaveButton slug={supplier.slug} saved={saved.includes(supplier.slug)} onChange={(on) => markSaved(supplier.slug, on)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="listing-grid">
                {makers.map((supplier) => (
                  <article className="source-card maker-card" key={supplier.slug}>
                    <div className="media"><img src={(galleries[supplier.slug] ?? [EDITORIAL.sewing])[0]} alt="" /></div>
                    <p className="meta"><i />{supplier.verification === "verified_direct" ? "Vetted" : "Manufacturer"}</p>
                    <h3><Link href={`/marketplace/${supplier.slug}`}>{supplier.name}</Link></h3>
                    <p className="small muted">{addressOf(supplier)}</p>
                    {supplier.verificationLabel === "Example profile" ? <p className="small muted">Example profile</p> : null}
                    <p className="small">{supplier.specialties[0] || supplier.categories[0] || "Garment production"}</p>
                    <Pills label="Makes" items={supplier.categories} />
                    <Pills label="Process" items={capabilityLabels(supplier)} />
                    <p className="spec small">MOQ {supplier.moq}</p>
                    <p className="small">Lead time {supplier.leadTime}</p>
                    <p className="small muted">Estimated range · sample {manufacturerEstimateRange(supplier).sample} · cut and sew {manufacturerEstimateRange(supplier).unit}</p>
                    <div className="row-actions" style={{ marginTop: 10 }}>
                      <Link className="btn ghost" href={`/marketplace/${supplier.slug}`}>View</Link>
                      <Link className="btn accent" href={`/jobs?partner=${encodeURIComponent(supplier.slug)}`}>Invite to Project</Link>
                      <SaveButton slug={supplier.slug} saved={saved.includes(supplier.slug)} onChange={(on) => markSaved(supplier.slug, on)} />
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : null}

          {tab === "designers" && designers.length === 0 ? <div className="notice">No designers match these filters.</div> : null}
          {tab === "designers" && designers.length > 0 ? (
            view === "table" ? (
              <table className="market-table">
                <thead><tr><th>Designer</th><th>Location</th><th>Rate</th><th>Turnaround</th><th></th></tr></thead>
                <tbody>
                  {designers.map((supplier) => (
                    <tr key={supplier.slug}>
                      <td><Link href={`/marketplace/${supplier.slug}`}>{supplier.name}</Link>{supplier.verificationLabel === "Sample profile" ? " · Sample" : ""}</td>
                      <td>{addressOf(supplier)}</td>
                      <td>{supplier.moq}</td>
                      <td>{supplier.leadTime}</td>
                      <td><SaveButton slug={supplier.slug} saved={saved.includes(supplier.slug)} onChange={(on) => markSaved(supplier.slug, on)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="listing-grid">
                {designers.map((supplier) => (
                  <article className="source-card" key={supplier.slug}>
                    <div className="media maker-card"><img src={(galleries[supplier.slug] ?? [EDITORIAL.pattern])[0]} alt="" /></div>
                    <p className="meta"><i />{supplier.verification === "verified_direct" ? "Vetted" : supplier.verificationLabel}</p>
                    <h3><Link href={`/marketplace/${supplier.slug}`}>{supplier.name}</Link></h3>
                    <p className="small muted">{addressOf(supplier)}</p>
                    <p className="small">{supplier.specialties[0] || "Apparel design"}</p>
                    <Pills label="Designs" items={supplier.categories} />
                    <Pills label="Services" items={supplier.specialties} />
                    <p className="spec small">{supplier.moq} · {supplier.leadTime}</p>
                    <p className="small muted">Estimated range · tech pack {designerEstimateRange(supplier).techPack} · capsule {designerEstimateRange(supplier).capsule}</p>
                    <div className="row-actions" style={{ marginTop: 10 }}>
                      <Link className="btn ghost" href={`/marketplace/${supplier.slug}`}>View designer</Link>
                      <Link className="btn accent" href={`/jobs?partner=${encodeURIComponent(supplier.slug)}`}>Invite to Project</Link>
                      <SaveButton slug={supplier.slug} saved={saved.includes(supplier.slug)} onChange={(on) => markSaved(supplier.slug, on)} />
                    </div>
                  </article>
                ))}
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
    </div>
  );
}
