import type { MetadataRoute } from "next";
import { sql } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await ensureSeeded();
  const suppliers = await sql<{ slug: string }>("select slug from suppliers");
  const staticRoutes = ["", "/studio", "/estimator", "/advisor", "/fabrics", "/manufacturers", "/designers", "/marketplace", "/jobs", "/projects", "/projects/ht-001", "/learn", "/pricing", "/claim", "/list"].map((path) => ({
    url: path || "/",
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));
  return [
    ...staticRoutes,
    ...suppliers.map((s) => ({ url: `/marketplace/${s.slug}`, changeFrequency: "weekly" as const, priority: 0.5 })),
  ];
}
