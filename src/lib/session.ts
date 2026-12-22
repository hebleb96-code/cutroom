import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";
import { ensureSeeded } from "./seed";
import { SESSION_COOKIE, SESSION_TOKEN_RE } from "./session-token";

export type SessionRow = {
  id: string;
  plan: string;
  audience: string;
  connects: number;
  stripe_customer_id: string | null;
  billing_confirmed: boolean;
};

const FREE_CONNECTS = 10;

async function unpaidSession(row: SessionRow): Promise<SessionRow> {
  if (row.billing_confirmed) return row;
  if (row.plan === "free" && row.connects <= FREE_CONNECTS) return row;
  const connects = Math.min(row.connects, FREE_CONNECTS);
  await sql(
    "update sessions set plan = 'free', audience = 'brand', connects = $2 where id = $1 and billing_confirmed = false",
    [row.id, connects],
  );
  return { ...row, plan: "free", audience: "brand", connects };
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function requireSession(): Promise<SessionRow> {
  await ensureSeeded();
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value ?? "";
  if (!SESSION_TOKEN_RE.test(token)) {
    throw new Error("Missing session");
  }
  const hash = tokenHash(token);
  const columns = "id, plan, audience, connects, stripe_customer_id, billing_confirmed";
  const rows = await sql<SessionRow>(`select ${columns} from sessions where token_hash = $1`, [hash]);
  if (rows[0]) return unpaidSession(rows[0]);
  const id = crypto.randomUUID();
  await sql("insert into sessions (id, token_hash) values ($1, $2) on conflict (token_hash) do nothing", [id, hash]);
  const created = await sql<SessionRow>(`select ${columns} from sessions where token_hash = $1`, [hash]);
  return unpaidSession(created[0]);
}

export function paidBrand(plan: string) {
  return plan === "brand_starter" || plan === "brand_studio";
}

export function paidSupply(plan: string) {
  return plan === "supply_pro" || plan === "verified_factory";
}
