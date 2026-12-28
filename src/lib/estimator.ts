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

export const QTY_TIERS = [10, 50, 100, 250, 500, 1000] as const;

export type GarmentId = (typeof GARMENTS)[number]["id"];
export type RegionId = (typeof REGIONS)[number]["id"];

export type EstimateInput = {
  garment: GarmentId;
  fabricPrice: number;
  fabricLabel: string;
  quantity: number;
  region: RegionId;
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
  const region = REGIONS.find((item) => item.id === input.region) ?? REGIONS[0];
  const quantity = Math.max(1, Math.round(input.quantity) || 1);
  const tier = qtyFactor(quantity);
  const fabricPrice = Math.max(0, input.fabricPrice);
  const fabricYards = money(garment.yards * 1.1);
  const fabricCost = money(fabricYards * fabricPrice);
  const trimCost = money(garment.trims);
  const laborCost = money(region.labor * garment.complexity * tier.factor);
  const finishCost = money((1.6 + garment.complexity * 0.7) * (region.id === "overseas" ? 0.85 : 1));
  const landedUnit = money(fabricCost + trimCost + laborCost + finishCost);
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
  const region = REGIONS.find((item) => item.id === input.region)?.label ?? input.region;
  const cash = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const params = new URLSearchParams({
    garment: estimate.garmentLabel,
    qty: String(Math.max(1, Math.round(input.quantity))),
    budget: `About $${cash(estimate.runTotal)} estimated total`,
    region,
    title: `${estimate.garmentLabel}, ${Math.max(1, Math.round(input.quantity))} units`,
    brief: `${estimate.garmentLabel} in ${input.fabricLabel} at about $${cash(input.fabricPrice)}/yd. ${Math.max(1, Math.round(input.quantity))} units. Production region: ${region}. Estimated landed cost about $${cash(estimate.landedUnit)}/unit. Estimated total about $${cash(estimate.runTotal)}, including development. These figures are industry benchmark estimates, not a factory quote.`,
  });
  return `/jobs?${params.toString()}`;
}

function regionFromSupplier(supplier: Supplier): RegionId {
  const blob = `${supplier.location} ${supplier.country}`.toLowerCase();
  if (/new york|nyc|garment district/.test(blob)) return "nyc";
  if (/los angeles|\bla\b/.test(blob)) return "la";
  if (/portugal|italy|france|spain|united kingdom|europe|lisbon|london/.test(blob)) return "europe";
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
