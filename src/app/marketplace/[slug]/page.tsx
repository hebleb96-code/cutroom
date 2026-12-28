import Link from "next/link";
import { notFound } from "next/navigation";
import { SupplierActions } from "@/components/SupplierActions";
import { getSupplier } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { specialtyLine, standingLine } from "@/lib/copy";
import { PhotoStrip } from "@/components/PhotoStrip";
import { telHref } from "@/lib/phone";
import { EDITORIAL, editorialForListing, swatchForFabric, swatchesForSupplier } from "@/lib/media";
import { httpUrl, jsonForScript } from "@/lib/public-json";
import { ensureSeeded } from "@/lib/seed";
import { capabilityLabels, isManufacturer } from "@/lib/sourcing";
import { ROLES } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SupplierPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supplier = await getSupplier(slug);
  if (!supplier) notFound();
  await ensureSeeded();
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
      <p><Link className="text-link" href={maker ? "/manufacturers" : "/fabrics"}>{maker ? "Back to manufacturers" : "Back to fabrics"}</Link></p>
      <div className="supplier-hero">
        <div className="media tall"><img src={gallery[0]} alt="" /></div>
        <div>
          <p className="meta"><i />{standingLine(supplier.verification)}</p>
          <h1>{supplier.name}</h1>
          <p className="lede">{specialtyLine(supplier)}</p>
          {maker ? <div className="cap-pills">{capabilityLabels(supplier).map((label) => <span key={label}>{label}</span>)}</div> : null}
          <div className="spec-list">
            <div><span className="quiet">Role</span><span>{role?.label ?? supplier.role}</span></div>
            <div><span className="quiet">Street address</span><span>{address}</span></div>
            <div><span className="quiet">Phone</span><span>{supplier.phone ? <a className="text-link" href={telHref(supplier.phone)}>{supplier.phone}</a> : "Phone not published"}</span></div>
            <div><span className="quiet">Website</span><span>{site ? <a className="text-link" href={site} target="_blank" rel="noopener noreferrer">{site}</a> : "Website not published"}</span></div>
            <div><span className="quiet">Specialties</span><span>{supplier.specialties.join(", ") || "See the note above"}</span></div>
            <div><span className="quiet">MOQ</span><span className="spec">{supplier.moq}</span></div>
            <div><span className="quiet">Lead time</span><span>{supplier.leadTime}</span></div>
          </div>
          {maker ? (
            <p style={{ marginTop: 16 }}>
              <Link className="btn accent" href={`/jobs?partner=${encodeURIComponent(supplier.slug)}`}>Request Quote / Invite to Project</Link>
            </p>
          ) : null}
        </div>
      </div>
      <section style={{ marginTop: 28 }}>
        <h2>{maker ? "Sample and portfolio" : "Fabric photo examples"}</h2>
        <div className="detail-strip">
          <PhotoStrip shots={gallery} label={`${supplier.name} fabric and trim examples`} />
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
    </main>
  );
}
