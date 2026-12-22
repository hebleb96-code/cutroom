import swatchMap from "@/data/swatch-map.json";
import supplierSwatches from "@/data/supplier-swatches.json";

export const EDITORIAL = {
  hero: "/images/editorial/hero-cutting-table.jpg",
  pattern: "/images/editorial/pattern-maker.jpg",
  sample: "/images/editorial/sample-room.jpg",
  sewing: "/images/editorial/sewing-floor.jpg",
  trims: "/images/editorial/trims-flatlay.jpg",
  bolts: "/images/editorial/fabric-bolts.jpg",
} as const;

export const SWATCHES = Object.entries(swatchMap as Record<string, string>).map(([id, src]) => ({ id, src }));

export function swatchForFabric(id: string) {
  return (swatchMap as Record<string, string>)[id] ?? null;
}

export function swatchesForSupplier(slug: string) {
  return ((supplierSwatches as Record<string, string[]>)[slug] ?? []).slice(0, 3);
}

export function swatchForKind(kind: string) {
  const picks: Record<string, string> = {
    hoodie: "/images/swatches/029.jpg",
    tee: "/images/swatches/000.jpg",
    dress: "/images/swatches/001.jpg",
    jacket: "/images/swatches/030.jpg",
    trousers: "/images/swatches/033.jpg",
    shirt: "/images/swatches/017.jpg",
  };
  return picks[kind] ?? "/images/swatches/010.jpg";
}

export const ROLE_PHOTOS: Record<string, string> = {
  designers: EDITORIAL.pattern,
  fabric_sources: EDITORIAL.bolts,
  fabric_sourcers: EDITORIAL.bolts,
  trim_sources: EDITORIAL.trims,
  pattern_makers: EDITORIAL.pattern,
  graders: EDITORIAL.pattern,
  sample_makers: EDITORIAL.sample,
  fpp: EDITORIAL.sewing,
  cmt: EDITORIAL.sewing,
  finishing: EDITORIAL.trims,
};

export function editorialForListing(role: string, categories: string[]) {
  const blob = `${role} ${categories.join(" ")}`.toLowerCase();
  if (blob.includes("denim")) return EDITORIAL.sample;
  if (role === "trim_sources" || blob.includes("trim") || blob.includes("label") || blob.includes("zipper") || blob.includes("button")) return EDITORIAL.trims;
  if (role === "fabric_sources" || role === "fabric_sourcers") return EDITORIAL.bolts;
  if (role === "pattern_makers" || role === "graders" || role === "designers") return EDITORIAL.pattern;
  if (role === "sample_makers") return EDITORIAL.sample;
  if (role === "finishing") return EDITORIAL.trims;
  return EDITORIAL.sewing;
}

export function bomVisual(component: string, kind: string) {
  const name = component.toLowerCase();
  if (name.includes("main fabric")) return { src: swatchForKind(kind), position: "center" };
  if (name.includes("rib") || name.includes("binding")) return { src: "/images/swatches/017.jpg", position: "center" };
  if (name.includes("lining")) return { src: "/images/swatches/038.jpg", position: "center" };
  if (name.includes("pocket")) return { src: "/images/swatches/000.jpg", position: "20% center" };
  if (name.includes("canvas") || name.includes("interfacing")) return { src: "/images/swatches/030.jpg", position: "center" };
  if (name.includes("thread")) return { src: EDITORIAL.trims, position: "88% 54%" };
  if (name.includes("zipper")) return { src: EDITORIAL.trims, position: "16% 28%" };
  if (name.includes("button") || name.includes("hook")) return { src: EDITORIAL.trims, position: "80% 18%" };
  if (name.includes("eyelet") || name.includes("snap") || name.includes("rivet")) return { src: EDITORIAL.trims, position: "61% 51%" };
  if (name.includes("care label")) return { src: EDITORIAL.trims, position: "27% 76%" };
  if (name.includes("label")) return { src: EDITORIAL.trims, position: "10% 74%" };
  if (name.includes("hangtag") || name.includes("tag")) return { src: EDITORIAL.trims, position: "40% 76%" };
  if (name.includes("drawcord") || name.includes("cord") || name.includes("elastic")) return { src: EDITORIAL.trims, position: "64% 73%" };
  if (name.includes("polybag") || name.includes("pack") || name.includes("bag")) return { src: EDITORIAL.hero, position: "8% 78%" };
  if (name.includes("shoulder")) return { src: EDITORIAL.sample, position: "70% 30%" };
  return { src: EDITORIAL.sewing, position: "50% 40%" };
}

export const STAGE_PHOTOS = [
  EDITORIAL.pattern,
  EDITORIAL.hero,
  EDITORIAL.bolts,
  EDITORIAL.pattern,
  EDITORIAL.sample,
  EDITORIAL.sample,
  EDITORIAL.sewing,
  EDITORIAL.trims,
  EDITORIAL.sewing,
  EDITORIAL.bolts,
];
