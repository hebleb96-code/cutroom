import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";

const ROLES = new Set(["manufacturer", "fabric", "designer"]);

function safeUrl(value: string) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function GET() {
  const session = await requireSession();
  const claims = await sql(
    `select id, name, role, profile_url, location, phone, capabilities, moq, status, created_at
     from profile_claims where session_id = $1 order by created_at desc`,
    [session.id],
  );
  return NextResponse.json({ claims });
}

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!body?.name || !body.role || !body.location) {
    return NextResponse.json({ error: "Name, role, and location are required." }, { status: 400 });
  }
  if (!ROLES.has(body.role)) return NextResponse.json({ error: "Choose manufacturer, fabric store, or designer." }, { status: 400 });
  const profileUrl = safeUrl((body.profileUrl ?? "").trim());
  if (body.profileUrl?.trim() && !profileUrl) {
    return NextResponse.json({ error: "Profile URL must be an http or https address." }, { status: 400 });
  }
  const id = crypto.randomUUID();
  await sql(
    `insert into profile_claims (id, session_id, name, role, profile_url, location, phone, capabilities, moq, status)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'queued')`,
    [
      id,
      session.id,
      body.name.slice(0, 120),
      body.role,
      profileUrl,
      body.location.slice(0, 160),
      (body.phone ?? "").slice(0, 40) || null,
      (body.capabilities ?? "").slice(0, 400) || null,
      (body.moq ?? "").slice(0, 80) || null,
    ],
  );
  return NextResponse.json({
    id,
    status: "queued",
    message: "Saved to this browser's verified queue. CutRoom did not contact the website or directory.",
  });
}
