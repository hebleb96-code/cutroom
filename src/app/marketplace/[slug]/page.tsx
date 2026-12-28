import Link from "next/link";
import { notFound } from "next/navigation";
import { SaveButton } from "@/components/SaveButton";
import { SupplierActions } from "@/components/SupplierActions";
import { getSupplier } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { specialtyLine, standingLine } from "@/lib/copy";
import { PhotoStrip } from "@/components/PhotoStrip";
import { telHref } from "@/lib/phone";
import { EDITORIAL, editorialForListing, swatchForFabric, swatchesForSupplier } from "@/lib/media";
import { httpUrl, jsonForScript } from "@/lib/public-json";
import { ensureSeeded } from "@/lib/seed";
import { designerEstimateRange, manufacturerEstimateRange } from "@/lib/estimator";
import { capabilityLabels, isDesigner, isManufacturer } from "@/lib/sourcing";
import { ROLES } from "@/lib/types";

export const dynamic = "force-dynamic";

const MACHINES = ["overlock", "coverstitch", "single-needle", "embroidery", "heat press", "flatlock", "bartack", "buttonhole"];

function publishedMachines(text: string) {
  const blob = text.toLowerCase();
  return MACHINES.filter((machine) => blob.includes(machine));
}

function takesOn(terms: string, description: string) {
  const blob = `${terms} ${description}`.toLowerCase();
  const badges = [
    [/beginner|emerging/, "Beginners"],
    [/small business/, "Small Businesses"],
    [/established|big brand/, "Big Brands"],
  ] as const;
  return badges.filter(([pattern]) => pattern.test(blob)).map(([, label]) => label);
}

export default async function SupplierPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await ensureSeeded();
  const supplier = await getSupplier(slug);
  if (!supplier) notFound();
  const fabrics = await sql<{ id: string; name: string }>("select id, name from fabrics where supplier_slug = $1 order by name", [slug]);
  const shots = [...new Set([
    ...swatchesForSupplier(supplier.slug),
    ...fabrics.map((fabric) => swatchForFabric(fabric.id)).filter((src): src is string => Boolean(src)),
  ])].slice(0, 3);
  const gallery = supplier.photos?.length ? supplier.photos.slice(0, 3) : (shots.length ? shots : [editorialForListing(supplier.role, supplier.categories)]);
  const role = ROLES.find((r) => r.id === supplier.role);
  const site = httpUrl(supplier.website);
  const address = supplier.location && !/see website|unspecified|not published/i.test(supplier.location)
    ? supplier.location
    : "Address not published";
  const maker = isManufacturer(supplier);
  const designer = isDesigner(supplier);
  const machines = publishedMachines(`${supplier.description} ${supplier.specialties.join(" ")} ${supplier.terms}`);
  const fit = takesOn(supplier.terms, supplier.description);
  const hours = /hours|open /i.test(supplier.description) ? supplier.description : "Opening hours not published";
  const back = designer ? ["/designers", "Back to designers"] : maker ? ["/manufacturers", "Back to manufacturers"] : ["/fabrics", "Back to fabrics"];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: supplier.name,
    url: site ?? undefined,
    address: address === "Address not published" ? undefined : address,
    description: specialtyLine(supplier),
  };
  return (
    <main className="wrap page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(jsonLd) }} />
      <p><Link className="text-link" href={back[0]}>{back[1]}</Link></p>
      <div className="detail-layout">
        <div>
          <div className="supplier-hero">
            <div className="media tall"><img src={gallery[0] ?? EDITORIAL.sewing} alt="" /></div>
            <div>
              <p className="meta"><i />{supplier.verificationLabel === "Sample profile" || supplier.verificationLabel === "Example profile" ? supplier.verificationLabel : standingLine(supplier.verification)}</p>
              <h1>{supplier.name}</h1>
              <p className="lede">{specialtyLine(supplier)}</p>
              {maker || designer ? <div className="cap-pills">{(designer ? supplier.specialties : capabilityLabels(supplier)).map((label) => <span key={label}>{label}</span>)}</div> : null}
              <div className="spec-list">
                <div><span className="quiet">Role</span><span>{role?.label ?? supplier.role}</span></div>
                <div><span className="quiet">Street address</span><span>{address}</span></div>
                <div><span className="quiet">Phone</span><span>{supplier.phone ? <a className="text-link" href={telHref(supplier.phone)}>{supplier.phone}</a> : "Phone not published"}</span></div>
                <div><span className="quiet">Website</span><span>{site ? <a className="text-link" href={site} target="_blank" rel="noopener noreferrer">{site}</a> : "Website not published"}</span></div>
                <div><span className="quiet">{designer ? "Rate" : "MOQ"}</span><span className="spec">{supplier.moq}</span></div>
                <div><span className="quiet">{designer ? "Turnaround" : "Lead time"}</span><span>{supplier.leadTime}</span></div>
              </div>
            </div>
          </div>

          {maker || designer ? (
            <>
              <section style={{ marginTop: 28 }}>
                <h2>Overview</h2>
                <p>{supplier.description}</p>
                <p className="quiet">
                  <span className="spec">{supplier.categories.length}</span> categories · <span className="spec">{supplier.specialties.length}</span> specialties · <span className="spec">{gallery.length}</span> photos
                </p>
              </section>
              <section style={{ marginTop: 22 }}>
                <h2>{designer ? "Services" : "What they can do"}</h2>
                <div className="chip-row">{(designer ? supplier.specialties : capabilityLabels(supplier)).map((label) => <span key={label}>{label}</span>)}</div>
              </section>
              {maker ? (
                <section style={{ marginTop: 22 }}>
                  <h2>Equipment</h2>
                  {machines.length ? <div className="chip-row">{machines.map((machine) => <span key={machine}>{machine}</span>)}</div> : <p>Equipment list not published.</p>}
                </section>
              ) : null}
              <section style={{ marginTop: 22 }}>
                <h2>{designer ? "What they design" : "What they make"}</h2>
                <div className="chip-row">{supplier.categories.length ? supplier.categories.map((category) => <span key={category}>{category}</span>) : <span>Categories not published</span>}</div>
              </section>
              <section style={{ marginTop: 22 }}>
                <h2>Takes on</h2>
                {fit.length ? <div className="chip-row">{fit.map((label) => <span key={label}>{label}</span>)}</div> : <p>Client fit not published.</p>}
              </section>
              <section style={{ marginTop: 22 }}>
                <h2>Estimated ranges</h2>
                {designer ? (
                  <p>Estimated range, not a quote: tech pack {designerEstimateRange(supplier).techPack}; capsule {designerEstimateRange(supplier).capsule}.</p>
                ) : (
                  <p>Estimated range, not a quote: sample {manufacturerEstimateRange(supplier).sample}; cut and sew {manufacturerEstimateRange(supplier).unit}.</p>
                )}
                <p className="small muted">Industry benchmark estimates. Confirm the actual rate with the listing.</p>
              </section>
              <section style={{ marginTop: 22 }}>
                <h2>Opening hours</h2>
                <p>{hours === supplier.description ? "See the listing note." : hours}</p>
              </section>
            </>
          ) : null}

          <section style={{ marginTop: 28 }}>
            <h2>{maker || designer ? "Sample and portfolio" : "Fabric photo examples"}</h2>
            <div className="detail-strip">
              <PhotoStrip shots={gallery} label={`${supplier.name} examples`} />
            </div>
            {fabrics.length ? (
              <ul className="cloth-examples">
                {fabrics.slice(0, 6).map((fabric) => {
                  const swatch = swatchForFabric(fabric.id);
                  const unique = swatch && fabrics.filter((item) => swatchForFabric(item.id) === swatch).length === 1;
                  return (
                    <li key={fabric.id}>
                      {unique ? <img src={swatch} alt="" /> : null}
                      <span>{fabric.name}</span>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>
          <div style={{ marginTop: 28 }}>
            <SupplierActions slug={supplier.slug} name={supplier.name} />
          </div>
        </div>
        {maker || designer ? (
          <aside className="detail-aside">
            <h2>{designer ? "Work with this designer" : "Work with this manufacturer"}</h2>
            <p className="small muted">{supplier.moq} · {supplier.leadTime}</p>
            <p className="small muted">{designer ? `Estimated tech pack ${designerEstimateRange(supplier).techPack}` : `Estimated cut and sew ${manufacturerEstimateRange(supplier).unit}`}</p>
            <p style={{ marginTop: 8 }}><Link className="text-link" href="/estimator">Open the cost estimator</Link></p>
            <div className="row-actions" style={{ marginTop: 12 }}>
              <SaveButton slug={supplier.slug} label="Save for later" />
              <Link className="btn accent" href={`/jobs?partner=${encodeURIComponent(supplier.slug)}`}>{designer ? "Invite to Project" : "Request Quote"}</Link>
            </div>
          </aside>
        ) : null}
      </div>
    </main>
  );
}
