import sharp from "sharp";
import { sql } from "./db";
import { ensureSeeded } from "./seed";
import { swatchForFabric } from "./media";

export type AdvisorMessage = { role: "user" | "assistant"; content: string };

export type AdvisorPreferences = {
  hand?: string;
  stretch?: string;
  budget?: string;
  season?: string;
};

export type AdvisorMatch = {
  fabricId: string;
  fabricName: string;
  fiber: string;
  price: string | null;
  fabricUrl: string;
  swatch: string | null;
  supplierSlug: string | null;
  supplierName: string;
  location: string | null;
  phone: string | null;
  website: string | null;
  why: string;
};

export type AdvisorResult = {
  mode: "vision" | "catalog";
  note: string | null;
  reply: string;
  garment: {
    silhouette: string;
    fiberWeave: string;
    weightGsm: string;
    drapeStructure: string;
  };
  yardage: string;
  lining: string;
  interfacing: string;
  trims: string[];
  tip: string;
  photo: { colors: string[]; brightness: string } | null;
  matches: AdvisorMatch[];
  houses: AdvisorHouse[];
};

export type AdvisorHouse = {
  slug: string;
  name: string;
  location: string | null;
  phone: string | null;
  website: string | null;
  photos: string[];
};

type FabricRow = {
  id: string;
  name: string;
  url: string;
  price_snapshot: string | null;
  note: string | null;
  fiber_hint: string;
  supplier_slug: string | null;
  supplier_host: string | null;
  archive: boolean;
};

type SupplierRow = {
  slug: string;
  name: string;
  location: string | null;
  phone: string | null;
  website: string | null;
  role: string;
  description: string;
  photos: string[] | string | null;
};

type TrimRow = { id: string; name: string; category: string; url: string; supplier_slug: string | null };

type PhotoRead = { colors: string[]; brightness: string; dataUrl: string };

const MAX_IMAGE_BYTES = 1_500_000;

export async function adviseFabric(input: {
  messages: AdvisorMessage[];
  image?: string | null;
  preferences?: AdvisorPreferences;
  allowModel: boolean;
}): Promise<AdvisorResult> {
  await ensureSeeded();
  const catalog = await loadCatalog();
  const transcript = input.messages.filter((message) => message.role === "user").map((message) => message.content).join("\n");
  const photo = input.image ? await readPhoto(input.image) : null;
  const intent = readIntent(transcript, input.preferences ?? {}, photo);
  const fallback = matchCatalog(intent, catalog, photo);

  const openai = process.env.OPENAI_API_KEY?.trim();
  const anthropic = process.env.ANTHROPIC_API_KEY?.trim();
  if (!input.allowModel || (!openai && !anthropic)) {
    return {
      ...fallback,
      mode: "catalog",
      note: openai || anthropic
        ? "Built-in catalog matching is active for this reply. Vision review resumes on the next open hour."
        : "Built-in catalog matching is active. Full vision review turns on once an AI key is configured.",
    };
  }

  try {
    const modeled = await askModel({ anthropic, openai, transcript, photo, catalog, intent });
    if (!modeled) return { ...fallback, mode: "catalog", note: "Built-in catalog matching is active because the vision model did not return a usable reading." };
    return modeled;
  } catch {
    return { ...fallback, mode: "catalog", note: "Built-in catalog matching is active because the vision model could not be reached." };
  }
}

async function loadCatalog() {
  const fabrics = await sql<FabricRow>(
    "select id, name, url, price_snapshot, note, fiber_hint, supplier_slug, supplier_host, archive from fabrics order by name",
  );
  const suppliers = await sql<SupplierRow>(
    "select slug, name, location, phone, website, role, description, photos from suppliers where role in ('fabric_sources', 'trim_sources', 'fabric_sourcers') order by cloth_hunt desc, name asc",
  );
  const trims = await sql<TrimRow>("select id, name, category, url, supplier_slug from trims order by name");
  return { fabrics, suppliers, trims };
}

async function readPhoto(dataUrl: string): Promise<PhotoRead> {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
  if (!match) throw new Error("Photo must be a JPG, PNG, or WebP image.");
  const buffer = Buffer.from(match[2].replace(/\s/g, ""), "base64");
  if (buffer.length < 32 || buffer.length > MAX_IMAGE_BYTES) throw new Error("Photo is too large. Use an image under 1.5 MB after resizing.");
  const { data, info } = await sharp(buffer, { failOn: "none" })
    .rotate()
    .resize(48, 48, { fit: "inside" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const buckets = new Map<string, number>();
  let brightnessSum = 0;
  const pixels = info.width * info.height;
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    brightnessSum += (r + g + b) / 3;
    const name = colorName(r, g, b);
    buckets.set(name, (buckets.get(name) ?? 0) + 1);
  }
  const colors = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name]) => name);
  const brightnessValue = brightnessSum / Math.max(pixels, 1);
  const brightness = brightnessValue < 70 ? "dark" : brightnessValue > 180 ? "light" : "mid";
  const jpeg = await sharp(buffer, { failOn: "none" }).rotate().resize(1280, 1280, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 78 }).toBuffer();
  return { colors, brightness, dataUrl: `data:image/jpeg;base64,${jpeg.toString("base64")}` };
}

function colorName(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const light = (max + min) / 2;
  if (max - min < 18) {
    if (light < 40) return "black";
    if (light > 220) return "white";
    return "grey";
  }
  if (r > 150 && g > 120 && b < 90) return "gold";
  if (r > g && r > b) return g > 90 ? "orange" : b > 90 ? "pink" : "red";
  if (g > r && g > b) return "green";
  if (b > 120 && r < 90) return "navy";
  return "blue";
}

function readIntent(text: string, preferences: AdvisorPreferences, photo: PhotoRead | null) {
  const blob = `${text} ${preferences.hand ?? ""} ${preferences.stretch ?? ""} ${preferences.budget ?? ""} ${preferences.season ?? ""}`.toLowerCase();
  const fibers = ["silk", "wool", "linen", "cotton", "jersey", "denim", "leather", "velvet", "satin", "chiffon", "poplin", "fleece", "knit"].filter((fiber) => blob.includes(fiber));
  const garment = ["blazer", "jacket", "coat", "dress", "skirt", "trouser", "pant", "shirt", "tee", "hoodie", "suit"].find((item) => blob.includes(item)) ?? "garment";
  const budgetMatch = blob.match(/under\s*\$?\s*(\d+)/) || blob.match(/\$\s*(\d+)\s*\/?\s*yd/);
  const budget = preferences.budget === "under-25" ? 25 : preferences.budget === "under-50" ? 50 : budgetMatch ? Number(budgetMatch[1]) : null;
  return {
    blob,
    fibers,
    garment,
    budget,
    nyc: /\bnyc\b|new york|garment district/.test(blob),
    nycOnly: /nyc suppliers only|new york suppliers only|only nyc|only new york/.test(blob),
    summer: preferences.season === "summer" || /summer|resort|hot/.test(blob),
    winter: preferences.season === "winter" || /winter|coat|cold/.test(blob),
    structured: preferences.hand === "structured" || /structured|tailor|blazer|coat/.test(blob),
    drape: preferences.hand === "drape" || /drape|bias|slip|fluid/.test(blob),
    stretch: preferences.stretch === "stretch" || /stretch|jersey|knit/.test(blob),
    woven: preferences.stretch === "woven" || /woven|poplin|shirting/.test(blob),
    colors: photo?.colors ?? [],
  };
}

function matchCatalog(intent: ReturnType<typeof readIntent>, catalog: Awaited<ReturnType<typeof loadCatalog>>, photo: PhotoRead | null): AdvisorResult {
  const suppliers = new Map(catalog.suppliers.map((supplier) => [supplier.slug, supplier]));
  const ranked = catalog.fabrics
    .filter((fabric) => {
      const blob = `${fabric.name} ${fabric.fiber_hint}`.toLowerCase();
      if (!/lining|interfacing|interlining/.test(intent.blob) && /interlining|interfacing|lining/.test(blob)) return false;
      if (!intent.nycOnly) return true;
      const supplier = suppliers.get(fabric.supplier_slug ?? "");
      return /new york|garment district/.test(`${supplier?.location ?? ""} ${supplier?.name ?? ""}`.toLowerCase());
    })
    .map((fabric) => ({ fabric, score: scoreFabric(fabric, intent, suppliers.get(fabric.supplier_slug ?? "")) }))
    .sort((a, b) => b.score - a.score || a.fabric.name.localeCompare(b.fabric.name));
  const pool = ranked.length ? ranked : catalog.fabrics
    .map((fabric) => ({ fabric, score: scoreFabric(fabric, intent, suppliers.get(fabric.supplier_slug ?? "")) }))
    .sort((a, b) => b.score - a.score || a.fabric.name.localeCompare(b.fabric.name));
  const seen = new Set<string>();
  const unique = pool.filter((row) => {
    const key = row.fabric.name.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const picked = unique.filter((row) => row.score > 0).slice(0, 5);
  const chosen = (picked.length >= 3 ? picked : unique.slice(0, 5)).slice(0, 6);
  const matches = chosen.map(({ fabric, score }) => toMatch(fabric, suppliers.get(fabric.supplier_slug ?? ""), whyFor(fabric, intent, score)));
  const guide = guidance(intent);
  const trimNames = catalog.trims
    .filter((trim) => guide.trimHints.some((hint) => `${trim.name} ${trim.category}`.toLowerCase().includes(hint)))
    .slice(0, 3)
    .map((trim) => trim.name);
  const colorNote = photo ? ` The photo reads ${photo.brightness}, with ${photo.colors.join(", ")} as the main colors.` : "";
  const withinBudget = intent.budget && matches.some((match) => {
    const price = priceOf(match.price);
    return price != null && price <= intent.budget!;
  });
  const budgetNote = !intent.budget
    ? ""
    : withinBudget
      ? ` Matches at or under $${intent.budget}/yd are listed first when the catalog has a price.`
      : ` No catalog match in this set is listed at or under $${intent.budget}/yd.`;
  return {
    mode: "catalog",
    note: null,
    reply: `For a ${intent.garment}, start with ${guide.fiberWeave}. ${guide.drapeStructure}${colorNote}${budgetNote}`,
    garment: {
      silhouette: guide.silhouette,
      fiberWeave: guide.fiberWeave,
      weightGsm: guide.weightGsm,
      drapeStructure: guide.drapeStructure,
    },
    yardage: guide.yardage,
    lining: guide.lining,
    interfacing: guide.interfacing,
    trims: trimNames.length ? trimNames : guide.trimHints,
    tip: guide.tip,
    photo: photo ? { colors: photo.colors, brightness: photo.brightness } : null,
    matches,
    houses: pickHouses(intent, catalog),
  };
}

function pickHouses(intent: ReturnType<typeof readIntent>, catalog: Awaited<ReturnType<typeof loadCatalog>>): AdvisorHouse[] {
  const ranked = catalog.suppliers
    .map((supplier) => {
      const blob = `${supplier.name} ${supplier.location ?? ""} ${supplier.description}`.toLowerCase();
      let score = 0;
      if (intent.nyc && /new york|garment district|nyc/.test(blob)) score += 8;
      for (const fiber of intent.fibers) if (blob.includes(fiber)) score += 4;
      if (intent.blob.split(/\s+/).some((word) => word.length > 4 && blob.includes(word))) score += 2;
      if (supplier.website) score += 1;
      return { supplier, score };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.supplier.name.localeCompare(b.supplier.name))
    .slice(0, 4);
  return ranked.map(({ supplier }) => ({
    slug: supplier.slug,
    name: supplier.name,
    location: supplier.location,
    phone: supplier.phone,
    website: supplier.website,
    photos: Array.isArray(supplier.photos) ? supplier.photos : typeof supplier.photos === "string" ? JSON.parse(supplier.photos) as string[] : [],
  }));
}

function scoreFabric(fabric: FabricRow, intent: ReturnType<typeof readIntent>, supplier?: SupplierRow) {
  const cloth = `${fabric.name} ${fabric.fiber_hint} ${fabric.note ?? ""}`.toLowerCase();
  const blob = `${cloth} ${supplier?.location ?? ""}`.toLowerCase();
  let score = 1;
  for (const fiber of intent.fibers) if (cloth.includes(fiber)) score += 10;
  if (intent.fibers.length && !intent.fibers.some((fiber) => cloth.includes(fiber))) score -= 16;
  if (!intent.fibers.length) {
    if (intent.garment === "blazer" || intent.garment === "jacket" || intent.garment === "coat" || intent.garment === "suit") {
      if (/wool|tweed|flannel|suiting/.test(cloth)) score += 8;
    } else if (intent.garment === "dress" || intent.garment === "skirt") {
      if (/silk|linen|chiffon|satin|crepe/.test(cloth)) score += 7;
    } else if (intent.garment === "tee" || intent.garment === "hoodie") {
      if (/jersey|fleece|knit|cotton/.test(cloth)) score += 8;
    } else if (intent.garment === "shirt") {
      if (/poplin|shirting|cotton|linen/.test(cloth)) score += 7;
    }
  }
  if (intent.summer && /linen|cotton|voile|chiffon|silk/.test(cloth)) score += 4;
  if (intent.winter && /wool|fleece|flannel|coating/.test(cloth)) score += 4;
  if (intent.structured && /wool|denim|twill|canvas|suiting/.test(cloth)) score += 3;
  if (intent.drape && /silk|chiffon|satin|crepe|voile|charmeuse/.test(cloth)) score += 4;
  if (intent.stretch && /jersey|knit|stretch/.test(cloth)) score += 5;
  if (intent.woven && /poplin|shirting|linen|twill|woven/.test(cloth)) score += 3;
  for (const color of intent.colors) if (cloth.includes(color)) score += 3;
  const price = priceOf(fabric.price_snapshot);
  if (intent.budget && price != null) score += price <= intent.budget ? 6 : -8;
  if (intent.nyc && /new york|garment district/.test(`${supplier?.location ?? ""}`.toLowerCase())) score += 6;
  if (supplier?.website) score += 1;
  if (/sold out|archive/i.test(fabric.price_snapshot ?? "") || fabric.archive) score -= 6;
  return score;
}

function whyFor(fabric: FabricRow, intent: ReturnType<typeof readIntent>, score: number) {
  const bits = [`${fabric.fiber_hint} matches a ${intent.garment}`];
  if (intent.budget && priceOf(fabric.price_snapshot) != null && (priceOf(fabric.price_snapshot) ?? 0) <= intent.budget) bits.push(`the snapshot price is within $${intent.budget}/yd`);
  if (intent.nyc) bits.push("the house is checked against a New York location when the catalog has one");
  if (intent.colors.length) bits.push(`the reference photo leans ${intent.colors[0]}`);
  if (score < 4) bits.push("it is the closest cloth currently in the catalog");
  return bits.join("; ") + ".";
}

function toMatch(fabric: FabricRow, supplier: SupplierRow | undefined, why: string): AdvisorMatch {
  return {
    fabricId: fabric.id,
    fabricName: fabric.name,
    fiber: fabric.fiber_hint,
    price: fabric.price_snapshot,
    fabricUrl: fabric.url,
    swatch: swatchForFabric(fabric.id),
    supplierSlug: fabric.supplier_slug,
    supplierName: supplier?.name ?? fabric.supplier_host ?? "Catalog supplier",
    location: supplier?.location ?? null,
    phone: supplier?.phone ?? null,
    website: supplier?.website ?? fabric.url,
    why,
  };
}

function guidance(intent: ReturnType<typeof readIntent>) {
  if (intent.garment === "blazer" || intent.garment === "jacket" || intent.garment === "suit") {
    return {
      silhouette: "Structured tailored jacket",
      fiberWeave: intent.fibers.includes("wool") || !intent.fibers.length ? "Wool suiting or a firm wool blend" : intent.fibers.join(", "),
      weightGsm: "280–360 gsm for a year-round jacket",
      drapeStructure: "Keep the cloth dry and firm so the lapel and shoulder hold.",
      yardage: "About 2.5–3.2 yards of 60-inch cloth for a cropped jacket, plus 1.5 yards of lining.",
      lining: "Bemberg or silk habotai lining.",
      interfacing: "Fusible woven interfacing in the front, lapel, and hem.",
      trimHints: ["button", "lining", "interfacing"],
      tip: "Cut a sleeve toile in the fashion cloth before the fashion fabric is committed. Confirm the mill can repeat the dye lot.",
    };
  }
  if (intent.garment === "tee" || intent.garment === "hoodie") {
    return {
      silhouette: intent.garment === "hoodie" ? "Boxy knit hoodie" : "Knit tee",
      fiberWeave: intent.garment === "hoodie" ? "Cotton fleece or loopback" : "Cotton jersey",
      weightGsm: intent.garment === "hoodie" ? "350–450 gsm" : "180–240 gsm",
      drapeStructure: "The cloth should recover after stretch and not grow at the hem.",
      yardage: intent.garment === "hoodie" ? "About 2.2–2.8 yards, plus rib for cuffs and hem." : "About 1.4–1.8 yards of 60-inch jersey.",
      lining: "No lining.",
      interfacing: "Stay tape at the shoulder if the jersey is unstable.",
      trimHints: ["elastic", "label"],
      tip: "Wash a swatch before cutting. Jersey shrinks more in length than in width.",
    };
  }
  if (intent.garment === "shirt") {
    return {
      silhouette: "Woven shirt",
      fiberWeave: "Cotton poplin, oxford, or linen shirting",
      weightGsm: "110–160 gsm",
      drapeStructure: "A crisp hand for a collar stand; a softer linen if the shirt is meant to rumple.",
      yardage: "About 2–2.5 yards of 45–60 inch shirting.",
      lining: "No lining. Collar and cuff use the same cloth or a collar interlining.",
      interfacing: "Fusible shirting interfacing in collar, cuff, and placket.",
      trimHints: ["button", "interfacing"],
      tip: "Match the stripe or check at the pocket and placket before the marker is locked.",
    };
  }
  if (intent.garment === "skirt" || intent.garment === "trouser" || intent.garment === "pant") {
    return {
      silhouette: intent.garment === "skirt" ? "Skirt" : "Trouser",
      fiberWeave: intent.summer ? "Linen or cotton" : "Wool suiting, denim, or a firm cotton twill",
      weightGsm: intent.summer ? "140–200 gsm" : "220–320 gsm",
      drapeStructure: intent.drape ? "Let the cloth fall from the hip." : "A stable weave keeps the crease and pocket line.",
      yardage: "About 2–2.6 yards, more if the cloth is napped or checked.",
      lining: intent.garment === "skirt" ? "Optional lining if the cloth is sheer or pale." : "Pocketing, not a full lining.",
      interfacing: "Waistband interfacing.",
      trimHints: ["button", "zipper"],
      tip: "Buy extra yardage for a nap, stripe, or check. Confirm the usable width with the supplier.",
    };
  }
  return {
    silhouette: intent.drape ? "Fluid dress" : "Dress",
    fiberWeave: intent.fibers.length ? intent.fibers.join(", ") : intent.summer ? "Linen, cotton voile, or lightweight silk" : "Silk crepe, wool crepe, or a stable cotton",
    weightGsm: intent.summer ? "60–140 gsm" : "140–220 gsm",
    drapeStructure: intent.drape ? "Choose a cloth that falls on the bias and does not hold a hard crease." : "Balance drape with enough body for the seam lines.",
    yardage: "About 3–4.5 yards for a midi dress, more for a maxi or a wide sweep.",
    lining: "Line sheer or pale cloth with silk habotai or a lightweight cotton.",
    interfacing: "Light interfacing only at the neckline, facing, or waist stay.",
    trimHints: ["zipper", "button"],
    tip: "Hang a bias sample overnight before cutting a slip or bias dress. The cloth grows.",
  };
}

function priceOf(snapshot: string | null) {
  const match = snapshot?.match(/\$(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

async function askModel(input: {
  anthropic?: string;
  openai?: string;
  transcript: string;
  photo: PhotoRead | null;
  catalog: Awaited<ReturnType<typeof loadCatalog>>;
  intent: ReturnType<typeof readIntent>;
}): Promise<AdvisorResult | null> {
  const catalogText = JSON.stringify({
    fabrics: input.catalog.fabrics.map((fabric) => ({
      id: fabric.id,
      name: fabric.name,
      fiber: fabric.fiber_hint,
      price: fabric.price_snapshot,
      supplier: fabric.supplier_slug,
    })),
    suppliers: input.catalog.suppliers.slice(0, 40).map((supplier) => ({
      slug: supplier.slug,
      name: supplier.name,
      location: supplier.location,
      phone: supplier.phone,
      website: supplier.website,
    })),
    trims: input.catalog.trims.map((trim) => ({ name: trim.name, category: trim.category })),
  });
  const prompt = `You are a garment fabric sourcer. Use only fabric ids from this catalog. Return JSON only with keys reply, silhouette, fiberWeave, weightGsm, drapeStructure, yardage, lining, interfacing, trims (string array), tip, matches (array of {fabricId, why}). Pick 3 to 6 fabric ids. Do not invent suppliers, prices, or URLs.\nCatalog: ${catalogText}\nConversation:\n${input.transcript}\nPhoto colors: ${input.photo ? `${input.photo.brightness}; ${input.photo.colors.join(", ")}` : "none"}`;

  let text = "";
  if (input.anthropic) {
    const content: unknown[] = [{ type: "text", text: prompt }];
    if (input.photo) {
      content.push({
        type: "image",
        source: { type: "base64", media_type: "image/jpeg", data: input.photo.dataUrl.split(",")[1] },
      });
    }
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": input.anthropic, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: "claude-3-5-haiku-latest", max_tokens: 900, messages: [{ role: "user", content }] }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { content?: { text?: string }[] };
    text = data.content?.[0]?.text ?? "";
  } else if (input.openai) {
    const content: unknown[] = [{ type: "text", text: prompt }];
    if (input.photo) content.push({ type: "image_url", image_url: { url: input.photo.dataUrl } });
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${input.openai}` },
      body: JSON.stringify({ model: "gpt-4o-mini", temperature: 0.2, messages: [{ role: "user", content }] }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    text = data.choices?.[0]?.message?.content ?? "";
  }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < 0) return null;
  const parsed = JSON.parse(text.slice(start, end + 1)) as {
    reply?: string;
    silhouette?: string;
    fiberWeave?: string;
    weightGsm?: string;
    drapeStructure?: string;
    yardage?: string;
    lining?: string;
    interfacing?: string;
    trims?: unknown;
    tip?: string;
    matches?: { fabricId?: string; why?: string }[];
  };
  const suppliers = new Map(input.catalog.suppliers.map((supplier) => [supplier.slug, supplier]));
  const fabrics = new Map(input.catalog.fabrics.map((fabric) => [fabric.id, fabric]));
  const matches: AdvisorMatch[] = [];
  for (const item of parsed.matches ?? []) {
    const fabric = item.fabricId ? fabrics.get(item.fabricId) : undefined;
    if (!fabric || matches.some((match) => match.fabricId === fabric.id)) continue;
    matches.push(toMatch(fabric, suppliers.get(fabric.supplier_slug ?? ""), (item.why ?? "Chosen from the CutRoom catalog.").slice(0, 280)));
    if (matches.length === 6) break;
  }
  const fallback = matchCatalog(input.intent, input.catalog, input.photo);
  for (const match of fallback.matches) {
    if (matches.length >= 3) break;
    if (!matches.some((item) => item.fabricId === match.fabricId)) matches.push(match);
  }
  if (!matches.length) return null;
  return {
    mode: "vision",
    note: null,
    reply: (parsed.reply ?? fallback.reply).slice(0, 800),
    garment: {
      silhouette: (parsed.silhouette ?? fallback.garment.silhouette).slice(0, 180),
      fiberWeave: (parsed.fiberWeave ?? fallback.garment.fiberWeave).slice(0, 180),
      weightGsm: (parsed.weightGsm ?? fallback.garment.weightGsm).slice(0, 120),
      drapeStructure: (parsed.drapeStructure ?? fallback.garment.drapeStructure).slice(0, 240),
    },
    yardage: (parsed.yardage ?? fallback.yardage).slice(0, 240),
    lining: (parsed.lining ?? fallback.lining).slice(0, 240),
    interfacing: (parsed.interfacing ?? fallback.interfacing).slice(0, 240),
    trims: Array.isArray(parsed.trims) ? parsed.trims.filter((item): item is string => typeof item === "string").slice(0, 4) : fallback.trims,
    tip: (parsed.tip ?? fallback.tip).slice(0, 320),
    photo: fallback.photo,
    matches,
    houses: fallback.houses,
  };
}
