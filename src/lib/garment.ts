import { STAGES, type RoleId } from "./types";

export type GarmentKind = "hoodie" | "tee" | "dress" | "jacket" | "trousers" | "shirt";

export type BriefInput = {
  brief: string;
  kind?: GarmentKind;
  quantity?: number;
  gsm?: number;
  wastePct?: number;
  path?: "CMT" | "FPP" | "auto";
  retailPrice?: number;
};

export type BomLine = {
  component: string;
  spec: string;
  perGarment: number;
  unit: string;
  wastePct: number;
  runQty: number;
  notes: string;
};

export type StagePlan = {
  n: number;
  name: string;
  role: RoleId;
  deliverable: string;
  cost: string;
  time: string;
  fail: string;
  needed: boolean;
};

export type RfqDraft = {
  role: RoleId;
  title: string;
  stage: string;
  budget: string;
  moq: string;
  body: string;
};

export type CostModel = {
  path: "CMT" | "FPP";
  fabricYards: number;
  fabricCost: number;
  trimCost: number;
  makeCost: number;
  finishCost: number;
  freightDuty: number;
  landedUnit: number;
  landedRun: number;
  retailPrice: number;
  marginPct: number;
  notes: string[];
};

export type GarmentPlan = {
  brief: string;
  kind: GarmentKind;
  title: string;
  quantity: number;
  gsm: number;
  wastePct: number;
  regions: string[];
  construction: string[];
  stages: StagePlan[];
  bom: BomLine[];
  pom: { point: string; tolerance: string; note: string }[];
  costs: { cmt: CostModel; fpp: CostModel; recommended: "CMT" | "FPP" };
  rfqs: RfqDraft[];
  timelineWeeks: string;
  engine: "deterministic" | "llm";
};

const KIND_LABEL: Record<GarmentKind, string> = {
  hoodie: "Heavyweight hoodie",
  tee: "Cut-and-sew tee",
  dress: "Woven dress",
  jacket: "Structured jacket",
  trousers: "Trousers",
  shirt: "Woven shirt",
};

const BASE_YIELD: Record<GarmentKind, number> = {
  hoodie: 2.15,
  tee: 1.15,
  dress: 2.7,
  jacket: 2.55,
  trousers: 1.55,
  shirt: 1.75,
};

const FABRIC_PRICE: Record<GarmentKind, number> = {
  hoodie: 9.5,
  tee: 6.2,
  dress: 14,
  jacket: 16,
  trousers: 11,
  shirt: 10,
};

const CMT_MAKE: Record<GarmentKind, number> = {
  hoodie: 11.5,
  tee: 4.8,
  dress: 16,
  jacket: 28,
  trousers: 12,
  shirt: 9.5,
};

const FPP_FOB: Record<GarmentKind, number> = {
  hoodie: 22,
  tee: 7.5,
  dress: 28,
  jacket: 42,
  trousers: 20,
  shirt: 16,
};

export const PRESETS: { id: string; label: string; brief: string }[] = [
  { id: "hoodie", label: "450gsm Boxy Hoodie", brief: "450gsm garment-dyed boxy hoodie, 300 units, US or Portugal" },
  { id: "tee", label: "Cut-and-Sew House Tee", brief: "240gsm garment-dyed boxy tee, 200 units, Los Angeles CMT" },
  { id: "dress", label: "Silk Bias Dress", brief: "Silk bias dress with cupro lining, 80 units, Portugal or Italy" },
  { id: "jacket", label: "Structured Work Jacket", brief: "Wool-blend structured work jacket with Bemberg lining and horn buttons, 120 units, Portugal" },
  { id: "trousers", label: "Wide-leg Trousers", brief: "Wool suiting wide-leg trousers, 150 units, US or Portugal" },
];

function detectKind(text: string, fallback?: GarmentKind): GarmentKind {
  const t = text.toLowerCase();
  if (fallback) return fallback;
  if (/\bhoodie|sweatshirt|fleece\b/.test(t)) return "hoodie";
  if (/\bjacket|coat|blazer|outerwear\b/.test(t)) return "jacket";
  if (/\btrouser|pant|chino\b/.test(t)) return "trousers";
  if (/\bdress|gown\b/.test(t)) return "dress";
  if (/\bshirt|blouse|oxford\b/.test(t) && !/\bt-?shirt|tee\b/.test(t)) return "shirt";
  if (/\btee|t-shirt|tshirt\b/.test(t)) return "tee";
  return "hoodie";
}

function detectQty(text: string, fallback?: number) {
  if (fallback && fallback > 0) return Math.min(Math.round(fallback), 50000);
  const unit = text.match(/(\d[\d,]*)\s*(units|pcs|pieces|garments)\b/i);
  if (unit) {
    const n = Number(unit[1].replace(/,/g, ""));
    if (Number.isFinite(n) && n > 0) return Math.min(n, 50000);
  }
  const withoutGsm = text.replace(/\d[\d,]*\s*gsm/gi, " ");
  const m = withoutGsm.match(/\b(\d{2,5})\b/);
  if (!m) return 200;
  const n = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 1) return 200;
  return Math.min(n, 50000);
}

function detectGsm(text: string, kind: GarmentKind, fallback?: number) {
  if (fallback && fallback > 0) return Math.min(Math.round(fallback), 800);
  const m = text.match(/(\d{2,3})\s*gsm/i);
  if (m) return Number(m[1]);
  return { hoodie: 450, tee: 220, dress: 120, jacket: 320, trousers: 280, shirt: 140 }[kind];
}

function detectRegions(text: string) {
  const t = text.toLowerCase();
  const regions: string[] = [];
  const pairs: [RegExp, string][] = [
    [/\b(us|usa|united states|los angeles|\bla\b|new york|nyc)\b/, "United States"],
    [/\bportugal|porto\b/, "Portugal"],
    [/\bitaly|milan|prato\b/, "Italy"],
    [/\bvietnam|ho chi minh\b/, "Vietnam"],
    [/\bturkey|istanbul\b/, "Turkey"],
    [/\bindia|tirupur\b/, "India"],
    [/\bchina|guangzhou\b/, "China"],
    [/\bmexico\b/, "Mexico"],
  ];
  for (const [re, label] of pairs) if (re.test(t)) regions.push(label);
  return regions.length ? regions : ["United States", "Portugal"];
}

function constructionNotes(text: string, kind: GarmentKind) {
  const t = text.toLowerCase();
  const notes: string[] = [];
  if (/garment[- ]dye/.test(t)) notes.push("Garment dye after sew; add shrinkage allowance to the pattern before bulk.");
  if (/boxy/.test(t)) notes.push("Boxy block: confirm chest and body length on the proto before grading.");
  if (/distress|pinhole/.test(t)) notes.push("Distressing and pinholes belong on the wash spec, not only the moodboard.");
  if (/lining|bemberg|cupro/.test(t)) notes.push("Specify genuine cupro/Bemberg vs generic lining on the BOM.");
  if (/zip/.test(t) || kind === "hoodie" || kind === "jacket") notes.push("Call out zipper type, length, and tape color on the tech pack.");
  if (kind === "hoodie") notes.push("Rib spec, drawcord, and kangaroo or split pocket construction must be drawn.");
  if (kind === "dress") notes.push("Drape and lining behavior need a fit round in the intended cloth.");
  if (kind === "jacket") notes.push("Canvas, shoulder, and lining are separate BOM lines with their own MOQs.");
  return notes;
}

function bomFor(kind: GarmentKind, qty: number, gsm: number, wastePct: number): BomLine[] {
  const yards = BASE_YIELD[kind] * (gsm >= 400 ? 1.08 : 1);
  const runFabric = Math.ceil(yards * qty * (1 + wastePct / 100) * 10) / 10;
  const lines: BomLine[] = [
    {
      component: "Main fabric",
      spec: `${gsm} gsm ${kind === "dress" || kind === "shirt" || kind === "trousers" || kind === "jacket" ? "woven" : "knit"}`,
      perGarment: yards,
      unit: "yd",
      wastePct,
      runQty: runFabric,
      notes: "Yield is a starting estimate. Replace with the marker maker's consumption before bulk buy.",
    },
    {
      component: "Sewing thread",
      spec: "Poly corespun, Tex 30–40",
      perGarment: kind === "jacket" ? 180 : 90,
      unit: "m",
      wastePct: 8,
      runQty: Math.ceil((kind === "jacket" ? 180 : 90) * qty * 1.08),
      notes: "Match ticket to fabric weight.",
    },
    {
      component: "Main label",
      spec: "Woven center-fold",
      perGarment: 1,
      unit: "pc",
      wastePct: 3,
      runQty: Math.ceil(qty * 1.03),
      notes: "Confirm fold and size with the label house.",
    },
    {
      component: "Care label",
      spec: "Printed satin or Tyvek",
      perGarment: 1,
      unit: "pc",
      wastePct: 3,
      runQty: Math.ceil(qty * 1.03),
      notes: "Fiber content and care symbols must match the bulk fabric.",
    },
    {
      component: "Hangtag",
      spec: "Brand hangtag + string",
      perGarment: 1,
      unit: "pc",
      wastePct: 2,
      runQty: Math.ceil(qty * 1.02),
      notes: "",
    },
    {
      component: "Polybag",
      spec: "Clear garment bag with suffocation warning",
      perGarment: 1,
      unit: "pc",
      wastePct: 2,
      runQty: Math.ceil(qty * 1.02),
      notes: "",
    },
  ];

  if (kind === "hoodie") {
    lines.splice(1, 0,
      { component: "Rib", spec: `${Math.max(gsm - 80, 280)} gsm 2x2 rib`, perGarment: 0.22, unit: "yd", wastePct, runQty: Math.ceil(0.22 * qty * (1 + wastePct / 100) * 10) / 10, notes: "Cuff, hem, and optional hood lining rib." },
      { component: "Drawcord", spec: "Flat cotton cord + metal or rubber tips", perGarment: 1.3, unit: "m", wastePct: 5, runQty: Math.ceil(1.3 * qty * 1.05 * 10) / 10, notes: "" },
      { component: "Eyelets", spec: "Metal eyelets, hood", perGarment: 2, unit: "pc", wastePct: 4, runQty: Math.ceil(2 * qty * 1.04), notes: "" },
    );
  }
  if (kind === "tee") {
    lines.splice(1, 0, { component: "Neck rib or binding", spec: "Self or 1x1 rib", perGarment: 0.08, unit: "yd", wastePct, runQty: Math.ceil(0.08 * qty * (1 + wastePct / 100) * 100) / 100, notes: "" });
  }
  if (kind === "shirt") {
    lines.splice(1, 0,
      { component: "Interfacing", spec: "Fusible for collar, cuffs, placket", perGarment: 0.25, unit: "yd", wastePct: 10, runQty: Math.ceil(0.25 * qty * 1.1 * 10) / 10, notes: "" },
      { component: "Buttons", spec: "Sew-through, 16–18 ligne", perGarment: 9, unit: "pc", wastePct: 5, runQty: Math.ceil(9 * qty * 1.05), notes: "Include spare buttons on the hangtag if specified." },
    );
  }
  if (kind === "trousers") {
    lines.splice(1, 0,
      { component: "Pocketing", spec: "Cotton pocketing", perGarment: 0.35, unit: "yd", wastePct: 10, runQty: Math.ceil(0.35 * qty * 1.1 * 10) / 10, notes: "" },
      { component: "Zipper", spec: "Trouser fly zipper", perGarment: 1, unit: "pc", wastePct: 2, runQty: Math.ceil(qty * 1.02), notes: "" },
      { component: "Button or hook", spec: "Waist closure", perGarment: 1, unit: "pc", wastePct: 4, runQty: Math.ceil(qty * 1.04), notes: "" },
      { component: "Waistband interfacing", spec: "Fusible waistband", perGarment: 0.12, unit: "yd", wastePct: 10, runQty: Math.ceil(0.12 * qty * 1.1 * 100) / 100, notes: "" },
    );
  }
  if (kind === "dress") {
    lines.splice(1, 0,
      { component: "Lining", spec: "Cupro or Bemberg, confirm brand on invoice", perGarment: 1.6, unit: "yd", wastePct, runQty: Math.ceil(1.6 * qty * (1 + wastePct / 100) * 10) / 10, notes: "Ask whether the lining is genuine Bemberg." },
      { component: "Invisible zipper", spec: "Nylon coil, dress length", perGarment: 1, unit: "pc", wastePct: 2, runQty: Math.ceil(qty * 1.02), notes: "" },
    );
  }
  if (kind === "jacket") {
    lines.splice(1, 0,
      { component: "Lining", spec: "Bemberg cupro", perGarment: 1.8, unit: "yd", wastePct, runQty: Math.ceil(1.8 * qty * (1 + wastePct / 100) * 10) / 10, notes: "" },
      { component: "Interfacing / canvas", spec: "Fusible or hair canvas for fronts", perGarment: 0.7, unit: "yd", wastePct: 10, runQty: Math.ceil(0.7 * qty * 1.1 * 10) / 10, notes: "" },
      { component: "Buttons", spec: "Horn or corozo, front and sleeve", perGarment: 8, unit: "pc", wastePct: 6, runQty: Math.ceil(8 * qty * 1.06), notes: "" },
      { component: "Shoulder pads", spec: "Optional, confirm on proto", perGarment: 1, unit: "pr", wastePct: 2, runQty: Math.ceil(qty * 1.02), notes: "" },
    );
  }
  return lines;
}

function pomFor(kind: GarmentKind) {
  const common = [
    { point: "Chest / bust 1\" below armhole", tolerance: "±1.0 cm", note: "Measure flat, relaxed." },
    { point: "Body length from HPS", tolerance: "±1.0 cm", note: "HPS = high point shoulder." },
  ];
  if (kind === "hoodie" || kind === "tee" || kind === "shirt" || kind === "jacket") {
    common.push({ point: "Sleeve length from shoulder", tolerance: "±1.0 cm", note: "" });
  }
  if (kind === "trousers") {
    return [
      { point: "Waist relaxed", tolerance: "±1.0 cm", note: "" },
      { point: "Hip", tolerance: "±1.0 cm", note: "" },
      { point: "Inseam", tolerance: "±1.0 cm", note: "" },
      { point: "Front rise", tolerance: "±0.6 cm", note: "" },
    ];
  }
  if (kind === "dress") {
    common.push({ point: "Sweep", tolerance: "±1.5 cm", note: "Bias garments need a wider sweep tolerance." });
  }
  return common;
}

function costModel(kind: GarmentKind, qty: number, gsm: number, wastePct: number, path: "CMT" | "FPP", retailPrice: number): CostModel {
  const yards = BASE_YIELD[kind] * (gsm >= 400 ? 1.08 : 1) * (1 + wastePct / 100);
  const fabricUnit = yards * FABRIC_PRICE[kind] * (gsm / ({ hoodie: 450, tee: 220, dress: 120, jacket: 320, trousers: 280, shirt: 140 }[kind]));
  const trim = kind === "jacket" ? 6.5 : kind === "hoodie" ? 2.4 : kind === "dress" ? 3.2 : 1.6;
  const finish = /./.test(kind) ? (kind === "hoodie" || kind === "tee" ? 3.5 : 1.8) : 1.8;
  const make = path === "CMT" ? CMT_MAKE[kind] : FPP_FOB[kind];
  const materials = path === "CMT" ? fabricUnit + trim : 0;
  const freightDuty = path === "FPP" ? 2.4 : 1.6;
  const landedUnit = Math.round((materials + make + finish + freightDuty) * 100) / 100;
  const marginPct = retailPrice > 0 ? Math.round(((retailPrice - landedUnit) / retailPrice) * 1000) / 10 : 0;
  return {
    path,
    fabricYards: Math.round(yards * qty * 10) / 10,
    fabricCost: Math.round(fabricUnit * 100) / 100,
    trimCost: path === "CMT" ? trim : 0,
    makeCost: make,
    finishCost: finish,
    freightDuty,
    landedUnit,
    landedRun: Math.round(landedUnit * qty * 100) / 100,
    retailPrice,
    marginPct,
    notes: [
      "Figures are planning estimates for a first costing pass, not supplier quotes.",
      path === "CMT" ? "CMT assumes the brand buys fabric and trims and pays the factory to cut and sew." : "FPP FOB assumes the factory sources materials and delivers packed goods.",
      "Replace every line with swatch, lab-dip, and factory quotes before you commit a PO.",
    ],
  };
}

function rfqsFor(plan: Omit<GarmentPlan, "rfqs" | "engine">): RfqDraft[] {
  const region = plan.regions.join(" or ");
  const base = `${plan.title}. ${plan.quantity} units. Target regions: ${region}. GSM ${plan.gsm}. Waste allowance ${plan.wastePct}%.`;
  const roles: { role: RoleId; stage: string; title: string; budget: string }[] = [
    { role: "designers", stage: "Tech pack", title: `Tech pack and BOM for ${plan.title}`, budget: "$300–$1,000" },
    { role: "fabric_sources", stage: "Sourcing", title: `Fabric and trim quotes for ${plan.title}`, budget: "Swatches + bulk quote" },
    { role: "pattern_makers", stage: "Pattern / proto", title: `Base pattern and proto for ${plan.title}`, budget: "$150–$400 pattern" },
    { role: "sample_makers", stage: "Fit", title: `Fit and SMS samples for ${plan.title}`, budget: "$80–$300 / sample" },
    { role: "graders", stage: "Grading", title: `Grade and marker ${plan.title}`, budget: "$150–$400" },
    { role: plan.costs.recommended === "FPP" ? "fpp" : "cmt", stage: "Bulk", title: `${plan.costs.recommended} production for ${plan.title}`, budget: `Target landed about $${plan.costs.recommended === "FPP" ? plan.costs.fpp.landedUnit : plan.costs.cmt.landedUnit}/unit` },
    { role: "finishing", stage: "QC & ship", title: `AQL 2.5 inspection and freight for ${plan.title}`, budget: "$195–$495 QC" },
  ];
  const drafts = roles.map((r) => ({
    role: r.role,
    title: r.title,
    stage: r.stage,
    budget: r.budget,
    moq: String(plan.quantity),
    body: `${base}\n\nDeliverable: ${STAGES.find((s) => s.role === r.role)?.deliverable ?? "See stage brief"}.\nConstruction notes: ${plan.construction.join(" ")}\nPlease quote sample lead time, bulk lead time, MOQ, and unit or project price. Attach capability proof for any certification you claim.`,
  }));
  drafts.unshift({
    role: "fpp",
    title: `Full-package RFQ: ${plan.title}`,
    stage: "Full package",
    budget: `Target FOB about $${plan.costs.fpp.makeCost}/unit`,
    moq: String(plan.quantity),
    body: `${base}\n\nSingle full-package partner requested: fabric, trims, pattern support, PP sample, bulk, finishing, and pack. Quote FOB, MOQ per color, sample fees, and lead time from approved PP to ex-factory.`,
  });
  return drafts;
}

export function buildPlan(input: BriefInput): GarmentPlan {
  const brief = input.brief.trim().slice(0, 2000) || PRESETS[0].brief;
  const kind = detectKind(brief, input.kind);
  const quantity = detectQty(brief, input.quantity);
  const gsm = detectGsm(brief, kind, input.gsm);
  const wastePct = input.wastePct && input.wastePct > 0 ? Math.min(input.wastePct, 30) : 12;
  const regions = detectRegions(brief);
  const construction = constructionNotes(brief, kind);
  const retail = input.retailPrice && input.retailPrice > 0 ? input.retailPrice : Math.round((FPP_FOB[kind] * 4.2) * 1) ;
  const cmt = costModel(kind, quantity, gsm, wastePct, "CMT", retail);
  const fpp = costModel(kind, quantity, gsm, wastePct, "FPP", retail);
  const recommended: "CMT" | "FPP" = input.path === "CMT" || input.path === "FPP"
    ? input.path
    : quantity < 150 || /cmt|cut and sew|los angeles|\bla\b/i.test(brief)
      ? "CMT"
      : "FPP";
  const title = `${gsm}gsm ${KIND_LABEL[kind]}`;
  const stages: StagePlan[] = STAGES.map((s) => ({
    ...s,
    needed: !(recommended === "FPP" && (s.n === 4 || s.n === 6) ? false : false) || true,
  })).map((s) => ({
    ...s,
    needed: recommended === "FPP" ? s.n !== 6 : true,
  }));
  // For FPP, grading is usually inside the factory; still listed, marked optional via needed=false for stage 6 only when FPP.
  const partial = {
    brief,
    kind,
    title,
    quantity,
    gsm,
    wastePct,
    regions,
    construction,
    stages,
    bom: bomFor(kind, quantity, gsm, wastePct),
    pom: pomFor(kind),
    costs: { cmt, fpp, recommended },
    timelineWeeks: "16–24 weeks concept to shipped bulk",
  };
  return { ...partial, rfqs: rfqsFor(partial), engine: "deterministic" };
}

export function planToCsv(plan: GarmentPlan) {
  const header = "component,spec,per_garment,unit,waste_pct,run_qty,notes";
  const rows = plan.bom.map((b) =>
    [b.component, b.spec, b.perGarment, b.unit, b.wastePct, b.runQty, b.notes]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(","),
  );
  return [header, ...rows].join("\n");
}

export async function maybeEnhanceWithLlm(plan: GarmentPlan): Promise<GarmentPlan> {
  const openai = process.env.OPENAI_API_KEY?.trim();
  const anthropic = process.env.ANTHROPIC_API_KEY?.trim();
  if (!openai && !anthropic) return plan;
  const prompt = `You are a garment technical designer. Given this brief, return JSON only with keys construction (string array, max 6) and notes (string array, max 4). Do not invent supplier names or contact details.\nBrief: ${plan.brief}\nCurrent construction: ${plan.construction.join(" ")}`;
  try {
    let text = "";
    if (anthropic) {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": anthropic,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-3-5-haiku-latest",
          max_tokens: 500,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) return plan;
      const data = (await res.json()) as { content?: { text?: string }[] };
      text = data.content?.[0]?.text ?? "";
    } else if (openai) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${openai}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.2,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) return plan;
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      text = data.choices?.[0]?.message?.content ?? "";
    }
    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}");
    if (jsonStart < 0 || jsonEnd < 0) return plan;
    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as { construction?: unknown; notes?: unknown };
    const construction = Array.isArray(parsed.construction)
      ? parsed.construction.filter((x): x is string => typeof x === "string").slice(0, 6)
      : plan.construction;
    const extra = Array.isArray(parsed.notes)
      ? parsed.notes.filter((x): x is string => typeof x === "string").slice(0, 4)
      : [];
    return {
      ...plan,
      construction: construction.length ? construction : plan.construction,
      costs: {
        ...plan.costs,
        cmt: { ...plan.costs.cmt, notes: [...plan.costs.cmt.notes, ...extra] },
        fpp: { ...plan.costs.fpp, notes: [...plan.costs.fpp.notes, ...extra] },
      },
      engine: "llm",
    };
  } catch {
    return plan;
  }
}
