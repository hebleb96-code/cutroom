import { sql } from "./db";
import { ensureSeeded } from "./seed";
import type { RoleId, Supplier, Verification } from "./types";

type SupplierRow = {
  slug: string;
  name: string;
  role: RoleId;
  roles: RoleId[] | string;
  categories: string[] | string;
  specialties: string[] | string;
  location: string;
  country: string;
  website: string | null;
  phone: string | null;
  moq: string;
  lead_time: string;
  terms: string;
  description: string;
  source: string;
  source_url: string | null;
  verification: Verification;
  verification_label: string;
  cloth_hunt: boolean;
  photos: string[] | string | null;
};

function parseJson<T>(value: T | string, fallback: T): T {
  if (typeof value !== "string") return value ?? fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function mapSupplier(row: SupplierRow): Supplier {
  return {
    slug: row.slug,
    name: row.name,
    role: row.role,
    roles: parseJson(row.roles, [row.role]),
    categories: parseJson(row.categories, []),
    specialties: parseJson(row.specialties, []),
    location: row.location,
    country: row.country,
    website: row.website,
    phone: row.phone,
    moq: row.moq,
    leadTime: row.lead_time,
    terms: row.terms,
    description: row.description,
    source: row.source,
    sourceUrl: row.source_url,
    verification: row.verification,
    verificationLabel: row.verification_label,
    clothHunt: row.cloth_hunt,
    photos: parseJson(row.photos ?? [], []),
  };
}

export async function listSuppliers(filters: {
  q?: string;
  role?: string;
  country?: string;
  verification?: string;
  moq?: string;
  specialty?: string;
}) {
  await ensureSeeded();
  const rows = await sql<SupplierRow>(
    `select slug, name, role, roles, categories, specialties, location, country, website, phone, moq, lead_time, terms,
            description, source, source_url, verification, verification_label, cloth_hunt, photos
     from suppliers order by cloth_hunt desc, name asc`,
  );
  const q = (filters.q ?? "").trim().toLowerCase();
  return rows.map(mapSupplier).filter((s) => {
    if (filters.role && filters.role !== "all" && !s.roles.includes(filters.role as RoleId) && s.role !== filters.role) return false;
    if (filters.country && filters.country !== "all" && s.country !== filters.country) return false;
    if (filters.verification && filters.verification !== "all" && s.verification !== filters.verification) return false;
    if (filters.specialty && filters.specialty !== "all") {
      const blob = `${s.specialties.join(" ")} ${s.categories.join(" ")} ${s.description}`.toLowerCase();
      if (!blob.includes(filters.specialty.toLowerCase())) return false;
    }
    if (filters.moq && filters.moq !== "all") {
      const blob = s.moq.toLowerCase();
      if (filters.moq === "low" && !/(no minimum|low|12|25|50|yard|small)/.test(blob)) return false;
      if (filters.moq === "ask" && !/(ask|not published|confirm)/.test(blob)) return false;
    }
    if (q) {
      const blob = `${s.name} ${s.location} ${s.country} ${s.description} ${s.specialties.join(" ")} ${s.categories.join(" ")}`.toLowerCase();
      if (!blob.includes(q)) return false;
    }
    return true;
  });
}

export async function getSupplier(slug: string) {
  await ensureSeeded();
  const rows = await sql<SupplierRow>(
    `select slug, name, role, roles, categories, specialties, location, country, website, phone, moq, lead_time, terms,
            description, source, source_url, verification, verification_label, cloth_hunt, photos
     from suppliers where slug = $1`,
    [slug],
  );
  return rows[0] ? mapSupplier(rows[0]) : null;
}

export async function catalogStats() {
  await ensureSeeded();
  const suppliers = await sql<{ n: string }>("select count(*)::text as n from suppliers");
  const verified = await sql<{ n: string }>("select count(*)::text as n from suppliers where verification = 'verified_direct'");
  const fabrics = await sql<{ n: string }>("select count(*)::text as n from fabrics");
  const trims = await sql<{ n: string }>("select count(*)::text as n from trims");
  const countries = await sql<{ n: string }>("select count(distinct country)::text as n from suppliers");
  return {
    suppliers: Number(suppliers[0]?.n ?? 0),
    verifiedDirect: Number(verified[0]?.n ?? 0),
    fabrics: Number(fabrics[0]?.n ?? 0),
    trims: Number(trims[0]?.n ?? 0),
    countries: Number(countries[0]?.n ?? 0),
  };
}
