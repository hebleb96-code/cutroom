import type { Supplier } from "./types";

export const GARMENTS = [
  { id: "tee", label: "Heavyweight Tee", yards: 1.4, complexity: 1, trims: 1.2, category: "Streetwear" },
  { id: "hoodie", label: "Hoodie", yards: 2.2, complexity: 1.55, trims: 4.5, category: "Streetwear" },
  { id: "dress", label: "Slip / Bias Dress", yards: 2.8, complexity: 1.4, trims: 2.2, category: "Dresses" },
  { id: "blazer", label: "Structured Blazer", yards: 2.4, complexity: 2.35, trims: 8.5, category: "Suiting" },
  { id: "trousers", label: "Tailored Trousers", yards: 1.8, complexity: 1.7, trims: 3.4, category: "Suiting" },
  { id: "jeans", label: "Denim Jeans", yards: 1.7, complexity: 1.85, trims: 4.2, category: "Denim" },
  { id: "active", label: "Activewear Set", yards: 2.6, complexity: 1.75, trims: 3.1, category: "Activewear" },
  { id: "swim", label: "Swimwear", yards: 1.2, complexity: 1.5, trims: 3.6, category: "Swimwear" },
  { id: "coat", label: "Outerwear Coat", yards: 3.2, complexity: 2.55, trims: 12, category: "Outerwear" },
] as const;

export const FABRIC_PRESETS = [
  { id: "jersey", label: "Cotton jersey benchmark", price: 12, note: "Benchmark price, not a shop quote" },
  { id: "fleece", label: "Fleece benchmark", price: 28, note: "Benchmark price, not a shop quote" },
  { id: "silk", label: "Italian silk benchmark", price: 45, note: "Benchmark price, not a shop quote" },
  { id: "eyelet", label: "B&J eyelet benchmark", price: 50, note: "Matches the listed B&J eyelet yard price" },
] as const;

export const REGIONS = [
  { id: "nyc", label: "NYC Garment District", labor: 18 },
  { id: "la", label: "Los Angeles", labor: 14 },
  { id: "usa", label: "USA Domestic", labor: 12 },
  { id: "europe", label: "Portugal / Europe", labor: 9 },
  { id: "overseas", label: "Overseas", labor: 5.5 },
] as const;

export const ORIGINS = [
  { id: "usa-nyc", label: "USA — NYC", labor: 18, domestic: true, airKg: 1.4, seaKg: 1.4, makeDays: 18, airDays: 4, seaDays: 4, duty: "usa" },
  { id: "usa-la", label: "USA — LA", labor: 14, domestic: true, airKg: 1.4, seaKg: 1.4, makeDays: 20, airDays: 5, seaDays: 5, duty: "usa" },
  { id: "italy", label: "Italy", labor: 11, domestic: false, airKg: 7.8, seaKg: 2.3, makeDays: 32, airDays: 8, seaDays: 28, duty: "mfn" },
  { id: "portugal", label: "Portugal", labor: 9, domestic: false, airKg: 7.4, seaKg: 2.1, makeDays: 30, airDays: 8, seaDays: 26, duty: "mfn" },
  { id: "kosovo", label: "Kosovo", labor: 7.4, domestic: false, airKg: 7.6, seaKg: 2.2, makeDays: 28, airDays: 9, seaDays: 28, duty: "kosovo" },
  { id: "mexico", label: "Mexico", labor: 6.5, domestic: false, airKg: 4.2, seaKg: 1.1, makeDays: 24, airDays: 6, seaDays: 14, duty: "fta" },
  { id: "peru", label: "Peru", labor: 6.2, domestic: false, airKg: 5.4, seaKg: 1.5, makeDays: 28, airDays: 8, seaDays: 20, duty: "fta" },
  { id: "colombia", label: "Colombia", labor: 6.4, domestic: false, airKg: 5.2, seaKg: 1.4, makeDays: 28, airDays: 7, seaDays: 18, duty: "fta" },
  { id: "turkey", label: "Turkey", labor: 5.8, domestic: false, airKg: 7.1, seaKg: 2.0, makeDays: 32, airDays: 9, seaDays: 30, duty: "mfn" },
  { id: "india", label: "India", labor: 4.4, domestic: false, airKg: 8.2, seaKg: 1.7, makeDays: 36, airDays: 10, seaDays: 34, duty: "mfn" },
  { id: "vietnam", label: "Vietnam", labor: 4.6, domestic: false, airKg: 8.0, seaKg: 1.6, makeDays: 34, airDays: 9, seaDays: 32, duty: "mfn" },
  { id: "china", label: "China", labor: 4.8, domestic: false, airKg: 7.6, seaKg: 1.5, makeDays: 32, airDays: 8, seaDays: 30, duty: "china" },
] as const;

export const COMPARE_GROUPS = [
  { id: "usa", label: "USA (NYC/LA)", origins: ["usa-nyc", "usa-la"] },
  { id: "europe", label: "Portugal/Italy", origins: ["portugal", "italy"] },
  { id: "kosovo", label: "Kosovo", origins: ["kosovo"] },
  { id: "nearshore", label: "Peru/Mexico", origins: ["peru", "mexico"] },
  { id: "asia", label: "Vietnam/India", origins: ["vietnam", "india"] },
  { id: "china", label: "China", origins: ["china"] },
] as const;

const GARMENT_KG: Record<GarmentId, number> = {
  tee: 0.28, hoodie: 0.72, dress: 0.36, blazer: 0.95, trousers: 0.55, jeans: 0.7, active: 0.42, swim: 0.18, coat: 1.35,
};

export const QTY_TIERS = [10, 50, 100, 250, 500, 1000] as const;

export type GarmentId = (typeof GARMENTS)[number]["id"];
export type RegionId = (typeof REGIONS)[number]["id"];
export type OriginId = (typeof ORIGINS)[number]["id"];
export type ShipMethod = "air" | "sea" | "ground";

export type EstimateInput = {
  garment: GarmentId;
  fabricPrice: number;
  fabricLabel: string;
  quantity: number;
  region: RegionId;
  origin: OriginId;
  ship: ShipMethod;
  techPack: boolean;
  pattern: boolean;
  grading: boolean;
  sample: boolean;
  labels: boolean;
};

export type Estimate = {
  garmentLabel: string;
  development: { label: string; amount: number }[];
  developmentTotal: number;
  fabricYards: number;
  fabricCost: number;
  trimCost: number;
  laborCost: number;
  finishCost: number;
  makeUnit: number;
  freightUnit: number;
  dutyUnit: number;
  dutyRate: number;
  dutyNote: string;
  shipLabel: string;
  leadDays: number;
  landedUnit: number;
  productionTotal: number;
  runTotal: number;
  deposit: number;
  balance: number;
  wholesale: number;
  wholesaleMargin: number;
  retailLow: number;
  retailHigh: number;
  retailMarginLow: number;
  retailMarginHigh: number;
  quantityTier: string;
};

function money(value: number) {
  return Math.round(value * 100) / 100;
}

function qtyFactor(quantity: number) {
  if (quantity <= 10) return { factor: 1.45, label: "10 units" };
  if (quantity <= 50) return { factor: 1.25, label: "50 units" };
  if (quantity <= 100) return { factor: 1.1, label: "100 units" };
  if (quantity <= 250) return { factor: 1, label: "250 units" };
  if (quantity <= 500) return { factor: 0.9, label: "500 units" };
  return { factor: 0.82, label: "1000+ units" };
}

export function estimateGarment(input: EstimateInput): Estimate {
  const garment = GARMENTS.find((item) => item.id === input.garment) ?? GARMENTS[0];
  const origin = ORIGINS.find((item) => item.id === input.origin) ?? ORIGINS[1];
  const quantity = Math.max(1, Math.round(input.quantity) || 1);
  const tier = qtyFactor(quantity);
  const fabricPrice = Math.max(0, input.fabricPrice);
  const fabricYards = money(garment.yards * 1.1);
  const fabricCost = money(fabricYards * fabricPrice);
  const trimCost = money(garment.trims);
  const laborCost = money(origin.labor * garment.complexity * tier.factor);
  const finishCost = money((1.6 + garment.complexity * 0.7) * (origin.domestic ? 1 : 0.9));
  const makeUnit = money(fabricCost + trimCost + laborCost + finishCost);
  const ship: ShipMethod = origin.domestic ? "ground" : input.ship === "sea" ? "sea" : "air";
  const kg = GARMENT_KG[garment.id];
  const rate = ship === "sea" ? origin.seaKg : origin.airKg;
  const minimum = origin.domestic ? 28 : ship === "sea" ? 220 : 55;
  const freightUnit = money(Math.max(kg * rate, minimum / quantity));
  const dutyRate = dutyRateFor(origin.duty, garment.id);
  const dutyUnit = money(makeUnit * dutyRate);
  const landedUnit = money(makeUnit + freightUnit + dutyUnit);
  const leadDays = origin.makeDays + (ship === "sea" ? origin.seaDays : origin.airDays);
  const development = [
    input.techPack ? { label: "Tech pack", amount: 450 } : null,
    input.pattern ? { label: "Pattern making", amount: money(220 + garment.complexity * 40) } : null,
    input.grading ? { label: "Grading", amount: money(120 + garment.complexity * 25) } : null,
    input.sample ? { label: "Fit sample", amount: money(140 + garment.complexity * 55) } : null,
    input.labels ? { label: "Custom woven labels and packaging setup", amount: 180 } : null,
  ].filter((item): item is { label: string; amount: number } => Boolean(item));
  const developmentTotal = money(development.reduce((sum, item) => sum + item.amount, 0));
  const productionTotal = money(landedUnit * quantity);
  const runTotal = money(developmentTotal + productionTotal);
  const wholesale = money(landedUnit * 2.2);
  const retailLow = money(landedUnit * 3.5);
  const retailHigh = money(landedUnit * 4.5);
  const margin = (price: number) => (price > 0 ? Math.round(((price - landedUnit) / price) * 1000) / 10 : 0);
  return {
    garmentLabel: garment.label,
    development,
    developmentTotal,
    fabricYards,
    fabricCost,
    trimCost,
    laborCost,
    finishCost,
    makeUnit,
    freightUnit,
    dutyUnit,
    dutyRate,
    dutyNote: dutyNote(origin.duty, dutyRate),
    shipLabel: ship === "ground" ? "US ground" : ship === "sea" ? "Sea freight" : "Air express",
    leadDays,
    landedUnit,
    productionTotal,
    runTotal,
    deposit: money(runTotal / 2),
    balance: money(runTotal / 2),
    wholesale,
    wholesaleMargin: margin(wholesale),
    retailLow,
    retailHigh,
    retailMarginLow: margin(retailLow),
    retailMarginHigh: margin(retailHigh),
    quantityTier: tier.label,
  };
}

export function briefHref(input: EstimateInput, estimate: Estimate) {
  const region = ORIGINS.find((item) => item.id === input.origin)?.label ?? input.origin;
  const cash = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const params = new URLSearchParams({
    garment: estimate.garmentLabel,
    qty: String(Math.max(1, Math.round(input.quantity))),
    budget: `About $${cash(estimate.runTotal)} estimated total`,
    region,
    title: `${estimate.garmentLabel}, ${Math.max(1, Math.round(input.quantity))} units`,
    brief: `${estimate.garmentLabel} in ${input.fabricLabel} at about $${cash(input.fabricPrice)}/yd. ${Math.max(1, Math.round(input.quantity))} units. Origin: ${region}. Shipping: ${estimate.shipLabel}. Estimated true landed cost about $${cash(estimate.landedUnit)}/unit, including freight and estimated duty. Estimated total about $${cash(estimate.runTotal)}, including development. These figures are directional planning estimates, not a factory quote or customs advice.`,
  });
  return `/jobs?${params.toString()}`;
}

function mfnRate(garment: GarmentId) {
  if (garment === "jeans") return 0.166;
  if (garment === "dress" || garment === "swim") return 0.12;
  if (garment === "blazer" || garment === "trousers" || garment === "coat") return 0.175;
  return 0.165;
}

function dutyRateFor(kind: string, garment: GarmentId) {
  if (kind === "usa" || kind === "fta") return 0;
  const base = mfnRate(garment);
  return kind === "china" ? base + 0.075 : base;
}

function dutyNote(kind: string, rate: number) {
  const pct = `${Math.round(rate * 1000) / 10}%`;
  if (kind === "usa") return "0% estimated US import tariff for domestic production.";
  if (kind === "fta") return "0% directional FTA estimate. Qualification depends on the trade agreement and yarn rules.";
  if (kind === "china") return `${pct} directional estimate: standard apparel duty plus an elevated Section 301 China estimate.`;
  if (kind === "kosovo") return `${pct} directional standard apparel duty estimate for Kosovo. This estimate does not assume a US free-trade zero rate.`;
  return `${pct} directional standard apparel duty estimate.`;
}

export function compareOrigins(input: Omit<EstimateInput, "origin">) {
  return COMPARE_GROUPS.map((group) => {
    const rows = group.origins.map((origin) => estimateGarment({ ...input, origin }));
    const avg = (pick: (row: Estimate) => number) => money(rows.reduce((sum, row) => sum + pick(row), 0) / rows.length);
    return {
      label: group.label,
      makeUnit: avg((row) => row.makeUnit),
      freightUnit: avg((row) => row.freightUnit),
      dutyUnit: avg((row) => row.dutyUnit),
      landedUnit: avg((row) => row.landedUnit),
      runTotal: avg((row) => row.runTotal),
      leadDays: Math.round(rows.reduce((sum, row) => sum + row.leadDays, 0) / rows.length),
    };
  });
}

function regionFromSupplier(supplier: Supplier): RegionId {
  const blob = `${supplier.location} ${supplier.country}`.toLowerCase();
  if (/new york|nyc|garment district/.test(blob)) return "nyc";
  if (/los angeles|\bla\b/.test(blob)) return "la";
  if (/portugal|italy|france|spain|united kingdom|europe|lisbon|london/.test(blob)) return "europe";
  if (/kosovo|pristina|prizren/.test(blob)) return "europe";
  if (/mexico|peru|colombia|turkey|india|vietnam|china/.test(blob)) return "overseas";
  if (/united states|usa|california|texas|carolina|pennsylvania|oregon|illinois|minnesota/.test(blob) || supplier.country === "United States") return "usa";
  return "overseas";
}

export function manufacturerEstimateRange(supplier: Supplier) {
  const region = REGIONS.find((item) => item.id === regionFromSupplier(supplier)) ?? REGIONS[4];
  const sampleLow = Math.round(90 + region.labor * 2);
  const sampleHigh = Math.round(180 + region.labor * 8);
  const unitLow = money(region.labor * 1 * 1.1 + 4);
  const unitHigh = money(region.labor * 2.55 * 1.25 + 18);
  return {
    sample: `$${sampleLow}–$${sampleHigh}`,
    unit: `$${unitLow.toFixed(0)}–$${unitHigh.toFixed(0)} / unit`,
    note: "Estimated range",
  };
}

export function designerEstimateRange(supplier: Supplier) {
  const region = regionFromSupplier(supplier);
  const lift = region === "nyc" || region === "la" ? 1.15 : region === "overseas" ? 0.8 : 1;
  const techLow = Math.round(350 * lift);
  const techHigh = Math.round(900 * lift);
  const capsuleLow = Math.round(1800 * lift);
  const capsuleHigh = Math.round(4500 * lift);
  return {
    techPack: `$${techLow}–$${techHigh}`,
    capsule: `$${capsuleLow}–$${capsuleHigh}`,
    note: "Estimated range",
  };
}

export function yardPrice(snapshot: string | null) {
  const match = snapshot?.match(/\$(\d+(?:\.\d+)?)\s*\/\s*yd/i);
  return match ? Number(match[1]) : null;
}
