import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";

export async function POST(req: Request) {
  const session = await requireSession();
  const body = (await req.json().catch(() => null)) as { slug?: string; kind?: string; message?: string } | null;
  if (!body?.slug || (body.kind !== "invite" && body.kind !== "quote")) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const found = await sql("select slug from suppliers where slug = $1", [body.slug]);
  if (!found.length) return NextResponse.json({ error: "Unknown supplier" }, { status: 404 });
  await sql(
    "insert into inquiries (id, session_id, supplier_slug, kind, message) values ($1,$2,$3,$4,$5)",
    [crypto.randomUUID(), session.id, body.slug, body.kind, (body.message ?? "").slice(0, 1000)],
  );
  return NextResponse.json({ ok: true });
}
