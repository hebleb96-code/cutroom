import seed from "@/data/seed.json";
import { sql } from "./db";

type SeedSupplier = (typeof seed.suppliers)[number];

let seeding: Promise<void> | null = null;

export function catalogCounts() {
  return seed.counts;
}

export async function ensureSeeded() {
  if (!seeding) seeding = seedAll().catch((err) => {
    seeding = null;
    throw err;
  });
  await seeding;
}

async function seedAll() {
  const existing = await sql<{ n: string }>("select count(*)::text as n from suppliers");
  if (Number(existing[0]?.n ?? 0) > 0) {
    await refreshFeaturedSuppliers();
    await seedMarketplaceActivity();
    return;
  }

  for (const s of seed.suppliers as SeedSupplier[]) {
    await sql(
      `insert into suppliers (
        slug, name, role, roles, categories, specialties, location, country, website, phone,
        moq, lead_time, terms, description, source, source_url, verification, verification_label, cloth_hunt, photos
      ) values ($1,$2,$3,$4::jsonb,$5::jsonb,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20::jsonb)
      on conflict (slug) do nothing`,
      [
        s.slug, s.name, s.role, JSON.stringify(s.roles), JSON.stringify(s.categories), JSON.stringify(s.specialties),
        s.location, s.country, s.website, s.phone, s.moq, s.leadTime, s.terms, s.description, s.source, s.sourceUrl,
        s.verification, s.verificationLabel, s.clothHunt, JSON.stringify(s.photos ?? []),
      ],
    );
  }

  for (const f of seed.fabrics) {
    await sql(
      `insert into fabrics (id, name, url, image, price_snapshot, note, supplier_host, supplier_slug, fiber_hint, archive, slate_dress, verification)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'verified_direct') on conflict (id) do nothing`,
      [f.id, f.name, f.url, f.image, f.priceSnapshot, f.note, f.supplierHost, f.supplierSlug, f.fiberHint, f.archive, f.slateDress],
    );
  }

  for (const t of seed.trims) {
    await sql(
      `insert into trims (id, name, url, category, supplier_host, supplier_slug, slate_dress, verification)
       values ($1,$2,$3,$4,$5,$6,$7,'verified_direct') on conflict (id) do nothing`,
      [t.id, t.name, t.url, t.category, t.supplierHost, t.supplierSlug, t.slateDress],
    );
  }

  await refreshFeaturedSuppliers();
  await seedMarketplaceActivity();
}

const FEATURED_SLUGS = new Set([
  "mood-fabrics", "b-j-fabrics", "metro-textiles-nyc", "zarin-fabrics", "ny-elegant-fabrics", "elliott-berman-textiles",
  "fabrics-fabrics", "butterfly-fabrics-nyc", "gray-lines-linen", "beckenstein-men-s-fabrics", "prime-fabrics", "diana-fabrics",
  "district-leathers", "mendel-goldberg-fabrics", "east-coast-trimming", "ms-schmalberg", "pacific-trimming", "sil-thread",
  "steinlauf-stoller", "toho-shoji", "tinsel-trading", "zipperstop", "fabric-house-nyc", "spandex-house",
  "sample-mara-chen", "sample-owen-park", "sample-lina-voss", "sample-ade-rahman", "sample-june-ito",
  "sample-noor-ellis", "sample-priya-shah", "sample-leo-martin",
  "example-como-silk-room", "example-prato-tailoring", "example-paris-atelier", "example-lyon-knit",
  "example-porto-jersey", "example-lima-pima", "example-arequipa-alpaca", "example-medellin-active",
  "example-bogota-denim", "example-puebla-denim", "example-guadalajara-active", "example-izmir-volume",
  "example-guangzhou-run", "example-pristina-sew", "example-prizren-tailor",
]);

async function refreshFeaturedSuppliers() {
  for (const s of (seed.suppliers as SeedSupplier[]).filter((row) => FEATURED_SLUGS.has(row.slug))) {
    await sql(
      `insert into suppliers (
        slug, name, role, roles, categories, specialties, location, country, website, phone,
        moq, lead_time, terms, description, source, source_url, verification, verification_label, cloth_hunt, photos
      ) values ($1,$2,$3,$4::jsonb,$5::jsonb,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20::jsonb)
      on conflict (slug) do update set
        name = excluded.name,
        role = excluded.role,
        roles = excluded.roles,
        categories = excluded.categories,
        specialties = excluded.specialties,
        location = excluded.location,
        country = excluded.country,
        website = excluded.website,
        phone = excluded.phone,
        moq = excluded.moq,
        lead_time = excluded.lead_time,
        terms = excluded.terms,
        description = excluded.description,
        source = excluded.source,
        source_url = excluded.source_url,
        verification = excluded.verification,
        verification_label = excluded.verification_label,
        cloth_hunt = excluded.cloth_hunt,
        photos = excluded.photos`,
      [
        s.slug, s.name, s.role, JSON.stringify(s.roles), JSON.stringify(s.categories), JSON.stringify(s.specialties),
        s.location, s.country, s.website, s.phone, s.moq, s.leadTime, s.terms, s.description, s.source, s.sourceUrl,
        s.verification, s.verificationLabel, s.clothHunt, JSON.stringify(s.photos ?? []),
      ],
    );
  }
  for (const f of seed.fabrics.filter((row) => row.supplierSlug && FEATURED_SLUGS.has(row.supplierSlug))) {
    await sql(
      `insert into fabrics (id, name, url, image, price_snapshot, note, supplier_host, supplier_slug, fiber_hint, archive, slate_dress, verification)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'verified_direct') on conflict (id) do nothing`,
      [f.id, f.name, f.url, f.image, f.priceSnapshot, f.note, f.supplierHost, f.supplierSlug, f.fiberHint, f.archive, f.slateDress],
    );
  }
}

async function seedMarketplaceActivity() {
  const jobs = await sql<{ n: string }>("select count(*)::text as n from jobs");
  if (Number(jobs[0]?.n ?? 0) === 0) {
    const sampleJobs = [
      ["job-ht-pack", "Tech pack for 450gsm boxy hoodie", "Tech pack", "designers", "Hoodie", "$600–$900", "1 style", "Need flats, POM, BOM, and garment-dye callouts for a 450gsm boxy hoodie. DXF not required at this stage.", "Open", "Sample fee credited if we proceed to proto."],
      ["job-ht-fabric", "450gsm loopback and rib quotes", "Sourcing", "fabric_sources", "Hoodie", "Bulk quote", "300 units", "Need reorderable 450gsm loopback plus matching rib. GOTS preferred. Swatches to Los Angeles.", "Swatch approval then bulk", "Lab dip before bulk dye lot."],
      ["job-ht-pattern", "DXF pattern for boxy hoodie", "Pattern / proto", "pattern_makers", "Hoodie", "$250–$400", "Base size M", "Production pattern in DXF/AAMA, hood, kangaroo pocket, rib cuff and hem. Include sew-by notes.", "Proto approval", "Two revision rounds included."],
      ["job-dress-sample", "Silk-linen dress proto and fit", "Fit", "sample_makers", "Dress", "$180–$320 / sample", "2 samples", "Bias dress with cupro lining. Need proto in substitute cloth, then fit sample in near-final silk-linen.", "Fit sign-off", "Photos plus measurement sheet."],
      ["job-trouser-grade", "Grade wool trousers XS–XXL", "Grading", "graders", "Trousers", "$200–$350", "6 sizes", "Approved base pattern supplied as DXF. Need graded nest and marker yield estimate.", "Graded nest delivered", "Flag any proportion issues in XXL."],
      ["job-tee-cmt", "CMT run: 240gsm house tee", "Bulk", "cmt", "Tee", "$4.50–$6.50 CMT", "200 units", "Brand supplies fabric, rib, labels, and approved PP. Need coverstitch hem and neck. LA or nearby.", "PP, TOP, bulk", "No subcontracting without written approval."],
      ["job-jacket-fpp", "Full package wool jacket, 120 units", "Full package", "fpp", "Jacket", "FOB quote", "120 units", "Structured jacket, Bemberg lining, horn buttons. Portugal or US preferred. Need PP before bulk.", "PP golden sample then bulk", "AQL 2.5 before balance."],
      ["job-qc", "AQL 2.5 final inspection, 300 hoodies", "QC & ship", "finishing", "Hoodie", "$295–$450", "300 units", "Final random inspection to ANSI Z1.4 Level II, AQL 2.5. Report before balance payment.", "Inspection report", "Critical 0 / Major 2.5 / Minor 4.0."],
    ];
    for (const j of sampleJobs) {
      await sql(
        `insert into jobs (id, title, stage, role_needed, garment_category, budget, moq, description, milestones, tech_pack, status, is_sample)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'open', true) on conflict (id) do nothing`,
        [...j.slice(0, 9), "Sample brief — replace with your tech pack when posting."],
      );
    }

    const proposals = [
      ["prop-1", "job-tee-cmt", "Sample CMT line A", "$5.40", "$1,080", 10, 28, "150", "Coverstitch and flatlock on site. PP in 10 days. No dye house in-house."],
      ["prop-2", "job-tee-cmt", "Sample CMT line B", "$3.10", "$620", 21, 45, "500", "Price assumes 500 unit MOQ and a 240gsm substitute if bulk cloth is late."],
      ["prop-3", "job-tee-cmt", "Sample CMT line C", "$5.90", "$1,180", 8, 24, "100", "Can sew brand-supplied 240gsm. Includes TOP sample from first 50 units."],
    ];
    for (const p of proposals) {
      await sql(
        `insert into proposals (id, job_id, supplier_name, unit_price, project_quote, sample_lead_days, bulk_lead_days, moq, pitch)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (id) do nothing`,
        p,
      );
    }
  }

  await sql("update proposals set sample_cost = $1, capabilities = $2 where id = 'prop-1' and sample_cost is null", ["$180", "Coverstitch, flatlock"]);
  await sql("update proposals set sample_cost = $1, capabilities = $2 where id = 'prop-2' and sample_cost is null", ["$140", "Basic CMT, substitute cloth"]);
  await sql("update proposals set sample_cost = $1, capabilities = $2 where id = 'prop-3' and sample_cost is null", ["$210", "Coverstitch, TOP sample"]);
  await sql(
    `insert into jobs (id, title, stage, role_needed, garment_category, budget, moq, description, milestones, tech_pack, status, is_sample)
     values ('job-ht-bulk','CMT run: HT-001 signature hoodie','Bulk','cmt','Hoodie','Estimated budget attached','300 units','450gsm garment-dyed boxy hoodie, 300 units. Sample quotes only until a factory bids.','PP, TOP, bulk','Sample brief','open', true)
     on conflict (id) do nothing`,
  );
  const hoodieQuotes = [
    ["prop-ht-1", "job-ht-bulk", "Sample hoodie line A", "$18.40", "$5,520", 12, 35, "150", "Garment dye and coverstitch on site.", "$260", "Garment dye, coverstitch, rib"],
    ["prop-ht-2", "job-ht-bulk", "Sample hoodie line B", "$16.10", "$4,830", 18, 42, "300", "Price assumes brand-supplied 450gsm fleece.", "$220", "Cut and sew, no dye house"],
    ["prop-ht-3", "job-ht-bulk", "Sample hoodie line C", "$21.00", "$6,300", 9, 28, "100", "Includes PP and a fit sample before bulk.", "$310", "Pattern check, PP, AQL"],
  ];
  for (const quote of hoodieQuotes) {
    await sql(
      `insert into proposals (id, job_id, supplier_name, unit_price, project_quote, sample_lead_days, bulk_lead_days, moq, pitch, sample_cost, capabilities)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict (id) do nothing`,
      quote,
    );
  }

  const projects = await sql<{ n: string }>("select count(*)::text as n from projects");
  if (Number(projects[0]?.n ?? 0) === 0) {
    await sql(
      `insert into projects (id, title, brief, garment_type, current_stage, target_moq, path_type, plan_json)
       values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb) on conflict (id) do nothing`,
      [
        "ht-001",
        "HT-001 Signature House Hoodie",
        "450gsm garment-dyed boxy hoodie, 300 units, US or Portugal",
        "hoodie",
        5,
        300,
        "CMT",
        JSON.stringify({ note: "Demo project room seeded for CutRoom." }),
      ],
    );
    const miles = [
      [1, "Tech pack and BOM approved", 80000, "held"],
      [2, "Fabric swatches and lab dips approved", 45000, "held"],
      [3, "Proto and fit sample approved", 120000, "held"],
      [4, "PP golden sample approved", 90000, "held"],
      [5, "AQL 2.5 QC report passed", 60000, "held"],
      [6, "Bill of lading uploaded", 40000, "held"],
    ] as const;
    for (const [stage, title, amount, status] of miles) {
      await sql(
        `insert into milestones (id, project_id, stage, title, amount_cents, escrow_status, checklist)
         values ($1,$2,$3,$4,$5,$6,$7::jsonb) on conflict (id) do nothing`,
        [
          `ht-001-m${stage}`,
          "ht-001",
          stage,
          title,
          amount,
          status,
          JSON.stringify(checklistFor(stage)),
        ],
      );
    }
  }
  await sql("update milestones set escrow_status = 'held', released_at = null where project_id = 'ht-001' and escrow_status in ('released', 'funded', 'paid')");
}

function checklistFor(stage: number) {
  if (stage === 5) {
    return [
      { item: "Sample size matches the lot, ANSI Z1.4 Level II", done: false },
      { item: "Critical defects: 0 allowed", done: false },
      { item: "Major AQL 2.5 within accept number", done: false },
      { item: "Minor AQL 4.0 within accept number", done: false },
      { item: "POM within tech pack tolerance", done: false },
    ];
  }
  return [
    { item: "Deliverable uploaded or checked", done: stage < 3 },
    { item: "Brand approval recorded", done: stage < 3 },
  ];
}
