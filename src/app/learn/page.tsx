import Link from "next/link";
import { sql } from "@/lib/db";
import { EDITORIAL, STAGE_PHOTOS, swatchForFabric } from "@/lib/media";
import { httpUrl, jsonForScript } from "@/lib/public-json";
import { ensureSeeded } from "@/lib/seed";
import { ROLES, STAGES } from "@/lib/types";

export const dynamic = "force-dynamic";

const MATERIALS = [
  ["Fabric", "Woven and knit cloth. Stock fabrics carry lower minimums. Custom cloth can need 500 to 1,000 yards.", "Fibre content, woven or knit, price per yard, width, minimum, and whether it is deadstock."],
  ["Linings", "Cupro, viscose blends, and polyester finish jackets and dresses. Bemberg is a cupro brand made by Asahi Kasei.", "Is it genuine Bemberg, width, weight, and whether it is anti-static."],
  ["Interfacing", "Hidden cloth that shapes collars, cuffs, and plackets.", "Fusible or sew-in, weight, width, and which fabrics it is rated for."],
  ["Thread", "Industrial thread is sold by ticket or tex. Poly corespun is a common menswear choice.", "Fibre, size, colour range, and whether you buy cones or small spools."],
  ["Zippers", "Coil, metal, and molded plastic. Coil sizes often include 5, 8, and 10.", "Chain width, tooth material, length, colour, open or closed end, slider style."],
  ["Buttons", "Sew-through, shank, shell, and metal. Shell buttons can face wildlife inspection when exported.", "Size in lignes, material, hole count, and minimum quantity."],
  ["Snaps and rivets", "Press fasteners, rivets, eyelets, and jeans buttons need the matching installer.", "Cap and post sizes, finish, and the tool or machine required."],
  ["Elastic and webbing", "Narrow fabrics up to about 12 inches wide.", "Width, stretch percentage, fibre, and whether it is knitted, woven, or braided."],
  ["Labels and tags", "Woven main labels, care labels, and hang tags.", "Label type, fold, size, turnaround, and minimum per design."],
  ["Packaging", "Poly mailers for soft goods, kraft mailers, rigid boxes for premium pieces.", "Minimum, print method, recycled content, and proof process."],
];

const CERTS = [
  ["GOTS", "Organic fibre and processing. Ask for the certificate number and check it with the certifier."],
  ["OEKO-TEX", "Tests for harmful substances. A certificate does not by itself prove organic fibre."],
  ["GRS", "Recycled content claim. Confirm the scope covers the cloth you are buying."],
  ["WRAP", "Social compliance program used by many cut-and-sew factories."],
  ["BSCI", "Social audit framework. Ask for the latest audit date and scope."],
];

export default async function LearnPage() {
  await ensureSeeded();
  const fabrics = await sql<{ id: string; name: string; url: string; fiber_hint: string }>("select id, name, url, fiber_hint from fabrics order by name limit 12");
  return (
    <main>
      <section className="page-hero">
        <img src={EDITORIAL.sample} alt="Muslin toiles and finished samples on a studio rail" />
        <div className="scrim" />
        <div className="wrap">
          <h1>How a garment gets made</h1>
          <p className="lede">Orders can use 0% commission direct pay, or optional milestone protection when you want it.</p>
          <p className="lede">Deliverables, files, costs, and the role to hire at each stage.</p>
        </div>
      </section>
      <div className="wrap page">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript({
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: "Garment manufacturing from concept to shipment",
          step: STAGES.map((s) => ({ "@type": "HowToStep", name: s.name, text: s.deliverable })),
        }) }} />
        {STAGES.map((stage, i) => (
          <article className="learn-stage" id={`stage-${stage.n}`} key={stage.n}>
            <img src={STAGE_PHOTOS[i]} alt="" loading="lazy" />
            <div>
              <p className="spec small">{stage.time}</p>
              <h2>{stage.name}</h2>
              <p>{stage.deliverable}</p>
              <p className="small muted">{stage.cost}. Common failure: {stage.fail}</p>
              {stage.n === 4 || stage.n === 6 ? <p className="small">Ask for DXF or AAMA, not a paper-only pattern.</p> : null}
              {stage.n === 10 ? <p className="small">ANSI Z1.4 Level II, AQL 2.5: Critical 0 / Major 2.5 / Minor 4.0. For a 3,201–10,000 lot, 200 pieces are typically sampled and the lot fails above 10 major defects.</p> : null}
              <Link className="text-link" href={`/marketplace?role=${stage.role}`}>Hire {ROLES.find((r) => r.id === stage.role)?.label}</Link>
            </div>
          </article>
        ))}

        <h2 style={{ marginTop: 40 }}>Materials and what to ask</h2>
        {MATERIALS.map(([name, body, ask]) => (
          <article className="job-row" key={name}>
            <h3>{name}</h3>
            <div>
              <p>{body}</p>
              <p className="small muted">Ask the supplier: {ask}</p>
            </div>
          </article>
        ))}

        <h2 style={{ marginTop: 40 }}>Certificates</h2>
        {CERTS.map(([name, body]) => (
          <article className="job-row" key={name}>
            <h3>{name}</h3>
            <p>{body}</p>
          </article>
        ))}

        <h2 style={{ marginTop: 40 }}>Cloth Hunt fabrics</h2>
        <div className="rail">
          {fabrics.map((f) => {
            const src = swatchForFabric(f.id);
            return (
              <a key={f.id} className="swatch-card" href={httpUrl(f.url) ?? undefined} target="_blank" rel="noopener noreferrer">
                <img src={src ?? EDITORIAL.bolts} alt="" loading="lazy" />
                <h3>{f.name}</h3>
                <p className="spec small">{f.fiber_hint}</p>
              </a>
            );
          })}
        </div>
        <p style={{ marginTop: 16 }}><Link className="btn ghost" href="/marketplace?tab=swatches">Open the swatch wall</Link></p>
      </div>
    </main>
  );
}
