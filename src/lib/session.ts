import { cookies } from "next/headers";
import { sql } from "./db";
import { ensureSeeded } from "./seed";

export type SessionRow = {
  id: string;
  plan: string;
  audience: string;
  connects: number;
  stripe_customer_id: string | null;
};

export async function getSessionId() {
  const jar = await cookies();
  return jar.get("cutroom_sid")?.value ?? "";
}

export async function requireSession(): Promise<SessionRow> {
  await ensureSeeded();
  const id = await getSessionId();
  if (!id) {
    throw new Error("Missing session");
  }
  const rows = await sql<SessionRow>("select id, plan, audience, connects, stripe_customer_id from sessions where id = $1", [id]);
  if (rows[0]) return rows[0];
  await sql("insert into sessions (id) values ($1) on conflict (id) do nothing", [id]);
  const created = await sql<SessionRow>("select id, plan, audience, connects, stripe_customer_id from sessions where id = $1", [id]);
  return created[0];
}

export function paidBrand(plan: string) {
  return plan === "brand_starter" || plan === "brand_studio";
}

export function paidSupply(plan: string) {
  return plan === "supply_pro" || plan === "verified_factory";
}
