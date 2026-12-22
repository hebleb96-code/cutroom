import { MarketplaceClient } from "@/components/MarketplaceClient";
import { listSuppliers } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { EDITORIAL, swatchForFabric } from "@/lib/media";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const suppliers = await listSuppliers({});
  await ensureSeeded();
  const countries = await sql<{ country: string }>("select distinct country from suppliers order by country");
  const fabrics = await sql<{ id: string; name: string; url: string; price_snapshot: string | null; fiber_hint: string; archive: boolean; supplier_slug: string | null; supplier_host: string | null }>(
    "select id, name, url, price_snapshot, fiber_hint, archive, supplier_slug, supplier_host from fabrics order by name",
  );
  const trims = await sql<{ id: string; name: string; url: string; category: string; supplier_slug: string | null }>(
    "select id, name, url, category, supplier_slug from trims order by name",
  );

  return (
    <main>
      <section className="page-hero">
        <img src={EDITORIAL.bolts} alt="Rolled fabric bolts in a mill" />
        <div className="scrim" />
        <div className="wrap">
          <h1>Mills, rooms, and factories</h1>
          <p className="lede">Find the designer, mill, pattern room, or factory for the next stage. Confirm cloth, minimums, and certificates with the house before you order.</p>
        </div>
      </section>
      <div className="wrap page">
        <MarketplaceClient
          initial={params}
          suppliers={suppliers}
          countries={countries.map((c) => c.country)}
          fabrics={fabrics.map((fabric) => ({ ...fabric, swatch: swatchForFabric(fabric.id) }))}
          trims={trims}
        />
      </div>
    </main>
  );
}
