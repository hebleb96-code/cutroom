export type RoleId =
  | "designers"
  | "fabric_sources"
  | "fabric_sourcers"
  | "trim_sources"
  | "pattern_makers"
  | "graders"
  | "sample_makers"
  | "fpp"
  | "cmt"
  | "finishing";

export type Verification = "verified_direct" | "public_registry" | "unverified";

export type Supplier = {
  slug: string;
  name: string;
  role: RoleId;
  roles: RoleId[];
  categories: string[];
  specialties: string[];
  location: string;
  country: string;
  website: string | null;
  phone: string | null;
  moq: string;
  leadTime: string;
  terms: string;
  description: string;
  source: string;
  sourceUrl: string | null;
  verification: Verification;
  verificationLabel: string;
  clothHunt: boolean;
  photos: string[];
};

export type Fabric = {
  id: string;
  name: string;
  url: string;
  image: string | null;
  priceSnapshot: string | null;
  note: string | null;
  supplierHost: string;
  supplierSlug: string | null;
  fiberHint: string;
  archive: boolean;
  slateDress: boolean;
};

export type Trim = {
  id: string;
  name: string;
  url: string;
  category: string;
  supplierHost: string;
  supplierSlug: string | null;
  slateDress: boolean;
};

export const ROLES: { id: RoleId; label: string; blurb: string }[] = [
  { id: "designers", label: "Designers & Tech Pack Makers", blurb: "Flats, tech packs, BOMs, and 3D drape." },
  { id: "fabric_sources", label: "Fabric Sources", blurb: "Mills, jobbers, converters, and deadstock." },
  { id: "fabric_sourcers", label: "Independent Fabric Sourcers", blurb: "Agents who pull swatches and mill quotes." },
  { id: "trim_sources", label: "Material & Trim Sources", blurb: "Zippers, buttons, thread, labels, linings." },
  { id: "pattern_makers", label: "Pattern Makers", blurb: "First patterns and production DXF/AAMA files." },
  { id: "graders", label: "Graders & Marker Makers", blurb: "Size nests and computerized marker yield." },
  { id: "sample_makers", label: "Sample Makers", blurb: "Proto, fit, SMS, and PP samples." },
  { id: "fpp", label: "Full-Package Production", blurb: "Turnkey FOB from sourcing through pack." },
  { id: "cmt", label: "Cut-and-Sew Factories", blurb: "CMT lines when the brand supplies materials." },
  { id: "finishing", label: "Finishing, Dye, Print, QC & Logistics", blurb: "Wash, print, AQL inspection, freight, pack." },
];

export const STAGES = [
  { n: 1, name: "Concept & Technical Design", role: "designers", deliverable: "Front/back flats, detail callouts, optional 3D drape", cost: "$300–$800 / style", time: "1–2 weeks", fail: "Moodboards with no seam or construction callouts" },
  { n: 2, name: "Tech Pack, BOM & Target Costing", role: "designers", deliverable: "POM spec, BOM, stitch notes, target FOB and landed cost", cost: "$300–$1,000 freelance, or CutRoom Studio", time: "3–7 days", fail: "Missing tolerances and unpriced trims" },
  { n: 3, name: "Fabric & Trim Sourcing", role: "fabric_sources", deliverable: "Swatches, lab dips, GSM/composition, MOQ and lead-time quotes", cost: "Swatches $0–$150; sourcer $250–$1,000", time: "2–4 weeks", fail: "Retail or deadstock cloth that cannot be reordered for bulk" },
  { n: 4, name: "First Pattern & Proto Sample", role: "pattern_makers", deliverable: "Base-size DXF/AAMA pattern and first proto, often in substitute cloth", cost: "Pattern $150–$400; proto $75–$400", time: "2–4 weeks", fail: "Paper-only patterns a factory cannot import" },
  { n: 5, name: "Fit Rounds & Salesman Sample", role: "sample_makers", deliverable: "Fit comments, revised pattern, SMS in near-final fabric", cost: "$50–$300 per fit round", time: "1–3 weeks per round", fail: "Skipping fit on a real body and undocumented tweaks" },
  { n: 6, name: "Size Grading & Marker / Yield", role: "graders", deliverable: "Graded DXF/AAMA nest and marker plan at 82–93.5% yield", cost: "$150–$400 / style", time: "3–5 days", fail: "Over-ordering fabric or broken XL/XXL proportions" },
  { n: 7, name: "Pre-Production Golden Sample", role: "cmt", deliverable: "PP sample on the bulk line with actual fabric, trims, wash, labels", cost: "$100–$300, often credited to bulk", time: "1–3 weeks", fail: "Approving bulk without a PP sample in bulk materials" },
  { n: 8, name: "Bulk Production", role: "fpp", deliverable: "Cut-and-sew run plus TOP sample from the first 50–100 units", cost: "FOB varies by garment; 4–6 weeks", time: "4–6 weeks", fail: "Fabric-weight bait-and-switch or undisclosed subcontracting" },
  { n: 9, name: "Dye, Wash, Print & Finishing", role: "finishing", deliverable: "Garment dye, wash, print, embroidery, press, hangtags, polybags", cost: "$1–$12+ / unit", time: "1–2 weeks", fail: "Shrinkage ignored before garment dye" },
  { n: 10, name: "AQL 2.5 QC & Ship", role: "finishing", deliverable: "ANSI Z1.4 AQL 2.5 report, commercial invoice, packing list, bill of lading", cost: "QC $195–$495 bundled; freight 1–4 weeks", time: "1–4 weeks", fail: "Releasing the final balance before independent QC passes" },
] as const;
