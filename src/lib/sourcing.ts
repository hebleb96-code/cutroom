import type { RoleId, Supplier } from "./types";

export const FABRIC_ROLES: RoleId[] = ["fabric_sources", "fabric_sourcers", "trim_sources"];
export const MANUFACTURER_ROLES: RoleId[] = ["pattern_makers", "graders", "sample_makers", "fpp", "cmt", "finishing"];

export const DESIGN_SPECIALTIES = [
  ["creative", "Creative Direction & Collection Design"],
  ["technical", "Technical Design & Tech Packs"],
  ["3d", "3D Fashion (CLO3D / Browzwear)"],
  ["print", "Print & Graphic / Textile Design"],
  ["pattern", "Pattern & Fit Consulting"],
  ["sustainable", "Sustainable / Deadstock Design"],
] as const;

export const DESIGN_APPAREL = [
  ["dress", "Dresses & Womenswear"],
  ["streetwear", "Streetwear & Tees"],
  ["active", "Activewear & Athleisure"],
  ["outerwear", "Outerwear & Coats"],
  ["denim", "Denim"],
  ["knit", "Knitwear & Sweaters"],
  ["suiting", "Suiting & Tailoring"],
  ["swim", "Swimwear & Lingerie"],
  ["bridal", "Bridal & Eveningwear"],
  ["leather", "Accessories"],
] as const;

export const ENGAGEMENTS = [
  ["tech-pack", "Per Tech Pack"],
  ["style", "Per Style / Capsule"],
  ["hourly", "Hourly Rate"],
  ["retainer", "Full Collection Retainer"],
] as const;

export const CLIENT_FIT = [
  ["emerging", "Emerging Brands / Beginners"],
  ["small", "Small Businesses"],
  ["established", "Established Brands"],
] as const;

export const SORTS = [
  ["featured", "Featured"],
  ["rate", "Rate Low-High"],
  ["lead", "Lead Time"],
] as const;

export const FIBERS = [
  ["silk", "Silk"],
  ["cotton", "Cotton"],
  ["linen", "Linen"],
  ["wool", "Wool"],
  ["denim", "Denim"],
  ["knit", "Knit / Jersey"],
  ["velvet", "Velvet"],
  ["lace", "Lace / Embellished"],
  ["brocade", "Brocade / Jacquard"],
  ["leather", "Leather / Faux Leather"],
  ["stretch", "Spandex / Stretch"],
  ["lining", "Interlining / Lining"],
  ["trims", "Trims & Notions"],
  ["deadstock", "Deadstock"],
  ["sustainable", "Sustainable"],
] as const;

export const FABRIC_USES = [
  ["dress", "Dresses"],
  ["streetwear", "Streetwear / Tees / Hoodies"],
  ["suiting", "Suiting & Tailoring"],
  ["outerwear", "Outerwear / Coats"],
  ["active", "Activewear / Swim"],
  ["bridal", "Bridal / Formal"],
  ["home", "Home / Upholstery"],
] as const;

export const FABRIC_PLACES = [
  ["nyc", "NYC Garment District"],
  ["la", "LA"],
  ["us", "US"],
  ["europe", "Europe"],
  ["online", "Online"],
] as const;

export const STORE_TYPES = [
  ["wholesale", "Wholesale"],
  ["retail", "Retail"],
  ["deadstock", "Deadstock"],
  ["swatch", "Swatch-friendly"],
] as const;

export const STAGES = [
  ["pattern_makers", "Pattern Making"],
  ["graders", "Grading & Marking"],
  ["sample_makers", "Sample Making / Prototyping"],
  ["cmt", "Cut & Sew"],
  ["fpp", "Full-Package Production (FPP)"],
  ["finishing", "Finishing / QC / Packaging"],
] as const;

export const APPAREL = [
  ["dress", "Dresses & Womenswear"],
  ["streetwear", "Streetwear & Tees"],
  ["active", "Activewear & Athleisure"],
  ["swim", "Swimwear & Lingerie"],
  ["outerwear", "Outerwear & Coats"],
  ["denim", "Denim"],
  ["knit", "Knitwear"],
  ["suiting", "Suiting & Tailoring"],
  ["leather", "Leather & Accessories"],
] as const;

export const MOQ_BANDS = [
  ["prototype", "No Minimum / Prototypes"],
  ["small", "Small Batch (1–50)"],
  ["mid", "Mid-Run (50–300)"],
  ["bulk", "Bulk (300+)"],
] as const;

export const MAKER_PLACES = [
  ["nyc", "NYC Garment District"],
  ["la", "Los Angeles"],
  ["usa", "USA"],
  ["europe", "Portugal / Europe"],
  ["global", "Global"],
] as const;

export const MAKER_COUNTRIES = [
  ["usa", "USA Domestic"],
  ["nyc", "NYC Garment District"],
  ["la", "Los Angeles"],
  ["italy", "Italy"],
  ["portugal", "Portugal"],
  ["france", "France"],
  ["kosovo", "Kosovo"],
  ["peru", "Peru"],
  ["colombia", "Colombia"],
  ["mexico", "Mexico"],
  ["turkey", "Turkey"],
  ["india", "India"],
  ["vietnam", "Vietnam"],
  ["china", "China"],
] as const;

export const MAKER_TIERS = [
  ["usa", "USA Domestic — fast turnaround, low MOQ, $0 import tariff"],
  ["europe", "High-End / European Luxury — Italy, Portugal, France"],
  ["value-europe", "European Nearshore / Value Europe — Kosovo"],
  ["nearshore", "Nearshore / FTA — Peru, Colombia, Mexico"],
  ["volume", "Affordable / High-Volume — Turkey, India, Vietnam, China"],
] as const;

export const LEAD_TIMES = [
  ["ask", "Confirm with supplier"],
  ["published", "Lead time published"],
] as const;

export const BADGES = [
  ["verified", "Verified"],
  ["usa", "Made in USA"],
  ["sustainable", "Sustainable"],
  ["low-moq", "Low MOQ"],
] as const;

const EUROPE = ["united kingdom", "italy", "portugal", "france", "spain", "germany", "netherlands", "belgium", "poland", "romania", "turkey", "greece"];

export function supplierBlob(supplier: Supplier) {
  return `${supplier.name} ${supplier.location} ${supplier.country} ${supplier.description} ${supplier.specialties.join(" ")} ${supplier.categories.join(" ")} ${supplier.moq} ${supplier.leadTime} ${supplier.terms}`.toLowerCase();
}

export function isFabricSupplier(supplier: Supplier) {
  return FABRIC_ROLES.includes(supplier.role) || supplier.roles.some((role) => FABRIC_ROLES.includes(role));
}

export function isManufacturer(supplier: Supplier) {
  if (supplier.role === "designers") return false;
  return MANUFACTURER_ROLES.includes(supplier.role) || supplier.roles.some((role) => MANUFACTURER_ROLES.includes(role));
}

export function isDesigner(supplier: Supplier) {
  return supplier.role === "designers" || supplier.roles.includes("designers");
}

export function designSpecialtyMatch(blob: string, specialty: string) {
  if (specialty === "all") return true;
  const patterns: Record<string, RegExp> = {
    creative: /creative direction|collection design|fashion design/,
    technical: /tech pack|technical design/,
    "3d": /clo3d|browzwear|3d fashion|3d/,
    print: /print|graphic|textile design/,
    pattern: /pattern|fit consult/,
    sustainable: /sustainab|deadstock/,
  };
  return patterns[specialty]?.test(blob) ?? false;
}

export function engagementMatch(blob: string, engagement: string) {
  if (engagement === "all") return true;
  const patterns: Record<string, RegExp> = {
    "tech-pack": /tech pack/,
    style: /per style|capsule/,
    hourly: /hourly/,
    retainer: /retainer|collection/,
  };
  return patterns[engagement]?.test(blob) ?? false;
}

export function clientFitMatch(blob: string, fit: string) {
  if (fit === "all") return true;
  const patterns: Record<string, RegExp> = {
    emerging: /emerging|beginner/,
    small: /small business/,
    established: /established/,
  };
  return patterns[fit]?.test(blob) ?? false;
}

export function rateValue(supplier: Supplier) {
  const match = `${supplier.moq} ${supplier.terms}`.match(/\$(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

export function leadDays(supplier: Supplier) {
  const match = supplier.leadTime.match(/(\d+)/);
  return match ? Number(match[1]) : null;
}

export function pillList(items: string[], limit = 3) {
  const clean = items.map((item) => item.trim()).filter(Boolean);
  return { shown: clean.slice(0, limit), extra: Math.max(0, clean.length - limit) };
}

export function placeMatch(supplier: Supplier, place: string) {
  if (place === "all") return true;
  const blob = supplierBlob(supplier);
  const country = supplier.country.toLowerCase();
  if (place === "nyc") return /garment district|new york|\bnyc\b/.test(blob);
  if (place === "la") return /los angeles|\bla\b/.test(blob);
  if (place === "us" || place === "usa") return country === "united states" || /\busa\b|united states/.test(blob);
  if (place === "europe") return EUROPE.some((name) => country.includes(name) || blob.includes(name));
  if (place === "online") return country === "online" || /\bonline\b/.test(blob);
  if (place === "global") return true;
  return true;
}

export function makerCountryMatch(supplier: Supplier, country: string) {
  if (country === "all") return true;
  const blob = supplierBlob(supplier);
  const name = supplier.country.toLowerCase();
  if (country === "usa") return name === "united states" || /\busa\b|united states/.test(blob);
  if (country === "nyc") return /garment district|new york|\bnyc\b/.test(blob);
  if (country === "la") return /los angeles|\bla\b/.test(blob);
  return name === country || blob.includes(country);
}

export function makerTierMatch(supplier: Supplier, tier: string) {
  if (tier === "all") return true;
  const name = supplier.country.toLowerCase();
  if (tier === "usa") return makerCountryMatch(supplier, "usa");
  if (tier === "europe") return ["italy", "portugal", "france"].includes(name);
  if (tier === "value-europe") return name === "kosovo";
  if (tier === "nearshore") return ["peru", "colombia", "mexico"].includes(name);
  if (tier === "volume") return ["turkey", "india", "vietnam", "china"].includes(name);
  return true;
}

export function fiberMatch(blob: string, fiber: string) {
  if (fiber === "all") return true;
  const patterns: Record<string, RegExp> = {
    silk: /silk|chiffon|charmeuse|satin/,
    cotton: /cotton|poplin|voile|shirting/,
    linen: /linen/,
    wool: /wool|tweed|suiting/,
    denim: /denim/,
    knit: /knit|jersey|fleece/,
    velvet: /velvet/,
    lace: /lace|embellish|sequin|embroider/,
    brocade: /brocade|jacquard/,
    leather: /leather/,
    stretch: /stretch|spandex|lycra/,
    lining: /lining|interlining|interfacing|bemberg/,
    trims: /trim|button|zipper|notion|thread|label/,
    deadstock: /deadstock/,
    sustainable: /sustainab|organic|moodearth|gots|recycled/,
  };
  return patterns[fiber]?.test(blob) ?? blob.includes(fiber);
}

export function useMatch(blob: string, use: string) {
  if (use === "all") return true;
  const patterns: Record<string, RegExp> = {
    dress: /dress|womenswear|skirt/,
    streetwear: /streetwear|tee|hoodie|jersey|fleece/,
    suiting: /suit|tailor|wool|blazer/,
    outerwear: /outerwear|coat|jacket/,
    active: /active|swim|athleisure|stretch/,
    swim: /swim|lingerie/,
    bridal: /bridal|formal|silk|lace/,
    home: /upholster|drapery|home|chenille/,
    denim: /denim/,
    knit: /knit|jersey/,
    leather: /leather|accessor/,
  };
  return patterns[use]?.test(blob) ?? false;
}

export function storeMatch(supplier: Supplier, store: string) {
  if (store === "all") return true;
  const blob = supplierBlob(supplier);
  if (store === "wholesale") return /wholesale/.test(blob);
  if (store === "retail") return /retail|yard|shop/.test(blob) || supplier.clothHunt;
  if (store === "deadstock") return /deadstock/.test(blob);
  if (store === "swatch") return /swatch|sample/.test(blob) || supplier.clothHunt;
  return true;
}

export function moqBand(moq: string) {
  const blob = moq.toLowerCase();
  if (/no minimum|prototype|sample only|1\s*[-–]\s*\d/.test(blob)) return "prototype";
  const numbers = [...blob.matchAll(/\d+/g)].map((match) => Number(match[0])).filter((n) => n > 0 && n < 100000);
  const n = numbers[0];
  if (n != null) {
    if (n <= 1 && /no minimum|prototype/.test(blob)) return "prototype";
    if (n <= 50) return "small";
    if (n <= 300) return "mid";
    return "bulk";
  }
  if (/small|low moq|small-buyer|small batch/.test(blob)) return "small";
  if (/bulk|large/.test(blob)) return "bulk";
  return "ask";
}

export function badgeMatch(supplier: Supplier, badge: string) {
  if (badge === "all") return true;
  const blob = supplierBlob(supplier);
  if (badge === "verified") return supplier.verification === "verified_direct";
  if (badge === "usa") return placeMatch(supplier, "usa");
  if (badge === "sustainable") return /sustainab|organic|gots|recycled|ethical/.test(blob);
  if (badge === "low-moq") return ["prototype", "small"].includes(moqBand(supplier.moq));
  return true;
}

export function leadMatch(supplier: Supplier, lead: string) {
  if (lead === "all") return true;
  const blob = supplier.leadTime.toLowerCase();
  const published = !/confirm|ask|check current|not published/.test(blob);
  return lead === "published" ? published : !published;
}

export function priceValue(snapshot: string | null) {
  const match = snapshot?.match(/\$(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

export function capabilityLabels(supplier: Supplier) {
  const labels = STAGES.filter(([role]) => supplier.role === role || supplier.roles.includes(role)).map(([, label]) => label);
  return labels.length ? labels : supplier.categories.slice(0, 3);
}
