"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  FABRIC_PRESETS,
  GARMENTS,
  QTY_TIERS,
  REGIONS,
  briefHref,
  estimateGarment,
  type GarmentId,
  type RegionId,
} from "@/lib/estimator";

export type CatalogCloth = { id: string; name: string; price: number; supplier: string | null };

function dollars(value: number) {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

export function EstimatorClient({ cloths }: { cloths: CatalogCloth[] }) {
  const [garment, setGarment] = useState<GarmentId>("hoodie");
  const [fabricId, setFabricId] = useState("fleece");
  const [customPrice, setCustomPrice] = useState("28");
  const [quantity, setQuantity] = useState(100);
  const [region, setRegion] = useState<RegionId>("la");
  const [techPack, setTechPack] = useState(true);
  const [pattern, setPattern] = useState(true);
  const [grading, setGrading] = useState(true);
  const [sample, setSample] = useState(true);
  const [labels, setLabels] = useState(false);

  const fabric = useMemo(() => {
    const preset = FABRIC_PRESETS.find((item) => item.id === fabricId);
    if (preset) return { label: preset.label, price: Number(customPrice) || preset.price, note: preset.note };
    const cloth = cloths.find((item) => item.id === fabricId);
    if (cloth) return { label: cloth.name, price: Number(customPrice) || cloth.price, note: cloth.supplier ? `Catalog yard price from ${cloth.supplier}` : "Catalog yard price" };
    return { label: "Custom fabric", price: Number(customPrice) || 12, note: "Entered yard price" };
  }, [fabricId, customPrice, cloths]);

  const input = { garment, fabricPrice: fabric.price, fabricLabel: fabric.label, quantity, region, techPack, pattern, grading, sample, labels };
  const estimate = useMemo(() => estimateGarment(input), [garment, fabric.price, fabric.label, quantity, region, techPack, pattern, grading, sample, labels]);

  return (
    <div className="estimator-grid">
      <form className="ticket" onSubmit={(event) => event.preventDefault()}>
        <p className="notice">Industry benchmark estimates, not binding factory quotes. Confirm price, MOQ, and lead time with the manufacturer.</p>
        <label className="filter-label">Garment Type
          <select value={garment} onChange={(event) => setGarment(event.target.value as GarmentId)}>
            {GARMENTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="filter-label">Fabric Tier & Price/yd
          <select value={fabricId} onChange={(event) => {
            const next = event.target.value;
            setFabricId(next);
            const preset = FABRIC_PRESETS.find((item) => item.id === next);
            const cloth = cloths.find((item) => item.id === next);
            setCustomPrice(String(preset?.price ?? cloth?.price ?? 12));
          }}>
            <optgroup label="Benchmark presets">
              {FABRIC_PRESETS.map((item) => <option key={item.id} value={item.id}>{item.label} · ${item.price}/yd</option>)}
            </optgroup>
            <optgroup label="CutRoom catalog">
              {cloths.map((item) => <option key={item.id} value={item.id}>{item.name} · ${item.price}/yd</option>)}
            </optgroup>
          </select>
        </label>
        <label className="filter-label">Price per yard
          <input inputMode="decimal" value={customPrice} onChange={(event) => setCustomPrice(event.target.value)} />
        </label>
        <p className="small muted">{fabric.note}. Fabric cost uses estimated yardage plus 10% wastage.</p>
        <label className="filter-label">Order Quantity
          <input type="range" min={10} max={1000} step={10} value={Math.min(1000, Math.max(10, quantity))} onChange={(event) => setQuantity(Number(event.target.value))} />
        </label>
        <div className="chips">
          {QTY_TIERS.map((tier) => (
            <button key={tier} className={`chip ${quantity === tier ? "on" : ""}`} type="button" onClick={() => setQuantity(tier)}>{tier === 1000 ? "1000+" : tier}</button>
          ))}
        </div>
        <label className="filter-label">Units
          <input inputMode="numeric" value={quantity} onChange={(event) => setQuantity(Math.max(1, Number(event.target.value) || 1))} />
        </label>
        <p className="small muted">Volume tier: {estimate.quantityTier}. Labor drops as the run grows.</p>
        <label className="filter-label">Production Region
          <select value={region} onChange={(event) => setRegion(event.target.value as RegionId)}>
            {REGIONS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <p className="quiet">Development</p>
        <label className="check-line"><input type="checkbox" checked={techPack} onChange={(event) => setTechPack(event.target.checked)} /> Include Tech Pack</label>
        <label className="check-line"><input type="checkbox" checked={pattern} onChange={(event) => setPattern(event.target.checked)} /> Pattern Making</label>
        <label className="check-line"><input type="checkbox" checked={grading} onChange={(event) => setGrading(event.target.checked)} /> Grading</label>
        <label className="check-line"><input type="checkbox" checked={sample} onChange={(event) => setSample(event.target.checked)} /> Fit Sample</label>
        <label className="check-line"><input type="checkbox" checked={labels} onChange={(event) => setLabels(event.target.checked)} /> Custom Woven Labels & Packaging</label>
      </form>

      <div className="ticket">
        <h2>Live breakdown</h2>
        <h3>Upfront development</h3>
        {estimate.development.length ? estimate.development.map((item) => (
          <p className="estimate-line" key={item.label}><span>{item.label}</span><span className="spec">{dollars(item.amount)}</span></p>
        )) : <p className="muted">No development items selected.</p>}
        <p className="estimate-line"><span>Development total</span><span className="spec">{dollars(estimate.developmentTotal)}</span></p>

        <h3>Per-unit landed cost</h3>
        <p className="estimate-line"><span>Fabric · {estimate.fabricYards} yd with wastage</span><span className="spec">{dollars(estimate.fabricCost)}</span></p>
        <p className="estimate-line"><span>Trims and notions</span><span className="spec">{dollars(estimate.trimCost)}</span></p>
        <p className="estimate-line"><span>Cut and sew labor</span><span className="spec">{dollars(estimate.laborCost)}</span></p>
        <p className="estimate-line"><span>Finishing, QC, and packaging</span><span className="spec">{dollars(estimate.finishCost)}</span></p>
        <p className="estimate-line"><span>Landed cost / unit</span><span className="spec">{dollars(estimate.landedUnit)}</span></p>

        <h3>Run and pricing</h3>
        <p className="estimate-line"><span>Production run</span><span className="spec">{dollars(estimate.productionTotal)}</span></p>
        <p className="estimate-line"><span>Total production run cost</span><span className="spec">{dollars(estimate.runTotal)}</span></p>
        <p className="estimate-line"><span>50% deposit</span><span className="spec">{dollars(estimate.deposit)}</span></p>
        <p className="estimate-line"><span>50% before shipping</span><span className="spec">{dollars(estimate.balance)}</span></p>
        <p className="estimate-line"><span>Suggested wholesale · 2.2x</span><span className="spec">{dollars(estimate.wholesale)} · {estimate.wholesaleMargin}% margin</span></p>
        <p className="estimate-line"><span>Suggested DTC retail · 3.5x–4.5x</span><span className="spec">{dollars(estimate.retailLow)}–{dollars(estimate.retailHigh)}</span></p>
        <p className="small muted">Gross margin at that retail range: {estimate.retailMarginLow}%–{estimate.retailMarginHigh}%.</p>
        <p style={{ marginTop: 16 }}>
          <Link className="btn accent" href={briefHref(input, estimate)}>Turn this estimate into a Project Brief</Link>
        </p>
      </div>
    </div>
  );
}
