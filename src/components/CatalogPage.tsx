import { MarketplaceClient } from "@/components/MarketplaceClient";
import { listSuppliers } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { editorialForListing, swatchForFabric, swatchesForSupplier } from "@/lib/media";
import { ensureSeeded } from "@/lib/seed";

export async function CatalogPage({
  params,
  section,
}: {
  params: Record<string, string | undefined>;
  section: "fabrics" | "manufacturers" | "designers";
}) {
  await ensureSeeded();
  const suppliers = await listSuppliers({});
  const fabrics = await sql<{ id: string; name: string; url: string; price_snapshot: string | null; fiber_hint: string; archive: boolean; supplier_slug: string | null; supplier_host: string | null }>(
    "select id, name, url, price_snapshot, fiber_hint, archive, supplier_slug, supplier_host from fabrics order by name",
  );
  const trims = await sql<{ id: string; name: string; url: string; category: string; supplier_slug: string | null }>(
    "select id, name, url, category, supplier_slug from trims order by name",
  );
  const fabricShots = new Map<string, string[]>();
  for (const fabric of fabrics) {
    const swatch = swatchForFabric(fabric.id);
    if (!swatch || !fabric.supplier_slug) continue;
    const current = fabricShots.get(fabric.supplier_slug) ?? [];
    if (current.length < 3) fabricShots.set(fabric.supplier_slug, [...current, swatch]);
  }
  const galleries = Object.fromEntries(suppliers.map((supplier) => {
    const shots = supplier.photos?.length
      ? supplier.photos.slice(0, 3)
      : [...new Set([...swatchesForSupplier(supplier.slug), ...(fabricShots.get(supplier.slug) ?? [])])].slice(0, 3);
    return [supplier.slug, shots.length ? shots : [editorialForListing(supplier.role, supplier.categories)]];
  }));
  return (
    <main>
      <MarketplaceClient
          initial={{ ...params, section, tab: params.tab ?? section }}
          suppliers={suppliers}
          fabrics={fabrics.map((fabric) => ({ ...fabric, swatch: swatchForFabric(fabric.id) }))}
          trims={trims}
          galleries={galleries}
        />
    </main>
  );
}
