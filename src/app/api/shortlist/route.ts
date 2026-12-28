import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";

export async function GET() {
  const session = await requireSession();
  const rows = await sql<{ supplier_slug: string }>("select supplier_slug from shortlists where session_id = $1", [session.id]);
  return NextResponse.json({ slugs: rows.map((row) => row.supplier_slug) });
}

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as { slug?: string } | null;
  if (!body?.slug) return NextResponse.json({ error: "Missing supplier" }, { status: 400 });
  const found = await sql("select slug from suppliers where slug = $1", [body.slug]);
  if (!found.length) return NextResponse.json({ error: "Unknown supplier" }, { status: 404 });
  await sql("insert into shortlists (session_id, supplier_slug) values ($1,$2) on conflict do nothing", [session.id, body.slug]);
  return NextResponse.json({ ok: true, saved: true });
}

export async function DELETE(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as { slug?: string } | null;
  if (!body?.slug) return NextResponse.json({ error: "Missing supplier" }, { status: 400 });
  await sql("delete from shortlists where session_id = $1 and supplier_slug = $2", [session.id, body.slug]);
  return NextResponse.json({ ok: true, saved: false });
}
