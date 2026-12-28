import { EstimatorClient } from "@/components/EstimatorClient";
import { sql } from "@/lib/db";
import { yardPrice } from "@/lib/estimator";
import { EDITORIAL } from "@/lib/media";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function EstimatorPage() {
  await ensureSeeded();
  const fabrics = await sql<{ id: string; name: string; price_snapshot: string | null; supplier_slug: string | null }>(
    "select id, name, price_snapshot, supplier_slug from fabrics order by name",
  );
  const cloths = fabrics.flatMap((fabric) => {
    const price = yardPrice(fabric.price_snapshot);
    return price == null ? [] : [{ id: fabric.id, name: fabric.name, price, supplier: fabric.supplier_slug }];
  });
  return (
    <main>
      <section className="page-hero">
        <img src={EDITORIAL.sample} alt="Sample garments on a worktable" />
        <div className="scrim" />
        <div className="wrap">
          <h1>Cost Estimator</h1>
          <p className="lede">Estimate development, landed unit cost, and a production run before you ask a factory to quote.</p>
        </div>
      </section>
      <div className="wrap page">
        <EstimatorClient cloths={cloths} />
      </div>
    </main>
  );
}
