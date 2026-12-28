import Link from "next/link";
import { JobTicket } from "@/components/JobTicket";
import { RoleIndex, SketchSlider, StageRail, SwatchRail, type RoleMeta } from "@/components/HomeEditorial";
import { HeroPhoto } from "@/components/Motion";
import { catalogStats, listSuppliers } from "@/lib/catalog";
import { retailerName } from "@/lib/copy";
import { sql } from "@/lib/db";
import { EDITORIAL, swatchForFabric } from "@/lib/media";
import { ensureSeeded } from "@/lib/seed";
import { ROLES } from "@/lib/types";

export const dynamic = "force-dynamic";

function concrete(values: string[], fallback: string) {
  const usable = values.filter((value) => value && !/ask|confirm|not published|check current|see website/i.test(value));
  return usable.sort((a, b) => a.length - b.length)[0] ?? fallback;
}

export default async function HomePage() {
  const stats = await catalogStats();
  await ensureSeeded();
  const suppliers = await listSuppliers({});
  const fabrics = await sql<{ id: string; name: string; fiber_hint: string; price_snapshot: string | null; supplier_host: string | null }>(
    "select id, name, fiber_hint, price_snapshot, supplier_host from fabrics order by name",
  );
  const swatches = fabrics
    .map((fabric) => {
      const src = swatchForFabric(fabric.id);
      return src
        ? { id: fabric.id, name: fabric.name, fiber: fabric.fiber_hint, retailer: retailerName(fabric.supplier_host), price: fabric.price_snapshot, src }
        : null;
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  const roles: RoleMeta[] = ROLES.map((role) => {
    const rows = suppliers.filter((supplier) => supplier.role === role.id || supplier.roles.includes(role.id));
    return {
      ...role,
      count: rows.length,
      moq: concrete(rows.map((row) => row.moq), "Minimum on request"),
      lead: concrete(rows.map((row) => row.leadTime), "Lead time on request"),
    };
  });

  return (
    <main>
      <section className="hero">
        <HeroPhoto src={EDITORIAL.hero} alt="Cutting table with cloth, pattern paper, shears, and a tape" />
        <div className="hero-scrim" />
        <div className="wrap hero-copy">
          <h1>Every specialist between a sketch and a finished garment.</h1>
          <p className="lede">A brief becomes a tech pack, a bill of materials, and the rooms that can make the piece.</p>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>Publish a brief, then compare the rooms that can make it</h2>
          <ol className="workflow">
            <li><span className="spec">1</span> Publish your project brief</li>
            <li><span className="spec">2</span> Compare quotes</li>
            <li><span className="spec">3</span> Connect with verified partners</li>
          </ol>
          <div className="entry-cards">
            <Link className="entry-card" href="/fabrics">
              <img src={EDITORIAL.bolts} alt="" />
              <h3>Fabrics</h3>
              <p>Mills, trim houses, and cloth, with fiber, price, and place filters.</p>
            </Link>
            <Link className="entry-card" href="/manufacturers">
              <img src={EDITORIAL.sewing} alt="" />
              <h3>Manufacturers</h3>
              <p>Pattern rooms, sample rooms, cut-and-sew, and full-package factories.</p>
            </Link>
            <Link className="entry-card" href="/designers">
              <img src={EDITORIAL.pattern} alt="" />
              <h3>Designers</h3>
              <p>Tech packs, fit, print, and collection design.</p>
            </Link>
            <Link className="entry-card" href="/advisor">
              <img src={EDITORIAL.sample} alt="" />
              <h3>Fabric advisor</h3>
              <p>Describe the garment or add a photo, then match catalog cloth.</p>
            </Link>
            <Link className="entry-card" href="/estimator">
              <img src={EDITORIAL.sample} alt="" />
              <h3>Cost Estimator</h3>
              <p>Benchmark development, landed unit cost, and a production run.</p>
            </Link>
            <Link className="entry-card" href="/claim">
              <img src={EDITORIAL.sewing} alt="" />
              <h3>List / Claim Your Factory</h3>
              <p>Founding Partner: 90 days free, then Supply Pro or Verified Factory.</p>
            </Link>
            <Link className="entry-card" href="/jobs">
              <img src={EDITORIAL.pattern} alt="" />
              <h3>Post a project</h3>
              <p>Publish the brief, then invite a manufacturer to quote.</p>
            </Link>
          </div>
          <JobTicket />
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>Fabric advisor</h2>
          <p className="lede">Say what you want to make, or add a photo. The desk matches cloth and suppliers from the catalog.</p>
          <p style={{ marginTop: 18 }}><Link className="btn" href="/advisor">Ask the fabric advisor</Link></p>
        </div>
      </section>

      <section className="band swatch-band">
        <div className="wrap">
          <h2>Cloth Hunt</h2>
          <p className="lede">Photographed fabrics, with the house that sells them. Open a swatch in the studio.</p>
        </div>
        <div className="swatch-band-rail">
          <SwatchRail swatches={swatches} />
        </div>
        <div className="wrap">
          <p className="quiet">
            <span className="spec">{stats.fabrics}</span> fabrics · <span className="spec">{stats.trims}</span> trims · <span className="spec">{stats.verifiedDirect}</span> verified houses · <span className="spec">{stats.suppliers}</span> listings
          </p>
        </div>
      </section>

      <section className="band dark">
        <div className="wrap">
          <h2>Ten stages</h2>
          <p className="lede">Concept through AQL 2.5. Each stage names the deliverable, the role, and the usual time.</p>
          <div style={{ marginTop: 28 }}>
            <StageRail swatches={swatches} />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>Flat and sample</h2>
          <p className="lede">Drag the divider. The technical flat sits on the left. The sample room sits on the right.</p>
          <div style={{ marginTop: 24 }}>
            <SketchSlider />
          </div>
        </div>
      </section>

      <section className="band dark">
        <div className="wrap">
          <h2>The rooms</h2>
          <p className="lede">Ten roles, from the first flat to the bill of lading.</p>
          <div style={{ marginTop: 8 }}>
            <RoleIndex roles={roles} />
          </div>
        </div>
      </section>
    </main>
  );
}
