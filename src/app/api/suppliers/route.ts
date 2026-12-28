import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";
import { ROLES } from "@/lib/types";

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "studio";
}

function safeHttps(url: string) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  await ensureSeeded();
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().toLowerCase();
  const rows = await sql<{ slug: string; name: string; role: string; location: string }>(
    "select slug, name, role, location from suppliers order by name asc",
  );
  const matches = rows.filter((row) => !q || `${row.name} ${row.location} ${row.role}`.toLowerCase().includes(q)).slice(0, 8);
  return NextResponse.json({ suppliers: matches });
}

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!body?.name || !body.role || !body.location || !body.country || !body.description) {
    return NextResponse.json({ error: "Name, role, location, country, and description are required." }, { status: 400 });
  }
  if (!ROLES.some((r) => r.id === body.role)) {
    return NextResponse.json({ error: "Unknown role." }, { status: 400 });
  }
  const website = safeHttps(body.website ?? "");
  if (body.website && !website) {
    return NextResponse.json({ error: "Website must be an https URL." }, { status: 400 });
  }
  let slug = slugify(body.name);
  const taken = await sql("select slug from suppliers where slug = $1", [slug]);
  if (taken.length) slug = `${slug}-${session.id.slice(0, 6)}`;
  await sql(
    `insert into suppliers (
      slug, name, role, roles, categories, specialties, location, country, website, phone, moq, lead_time, terms,
      description, source, source_url, verification, verification_label, cloth_hunt, owner_session
    ) values ($1,$2,$3,$4::jsonb,$5::jsonb,$6::jsonb,$7,$8,$9,null,$10,$11,$12,$13,$14,$15,'unverified','Unverified · self-listed', false, $16)`,
    [
      slug, body.name.slice(0, 120), body.role, JSON.stringify([body.role]), JSON.stringify([]), JSON.stringify([]),
      body.location.slice(0, 160), body.country.slice(0, 80), website, (body.moq || "Ask supplier").slice(0, 120),
      "Confirm with supplier", "Self-listed", body.description.slice(0, 1200),
      "Submitted on CutRoom", website, session.id,
    ],
  );
  return NextResponse.json({ slug });
}
