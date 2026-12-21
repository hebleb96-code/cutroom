import Link from "next/link";
import { notFound } from "next/navigation";
import { SupplierActions } from "@/components/SupplierActions";
import { getSupplier } from "@/lib/catalog";
import { placeLine, specialtyLine, standingLine } from "@/lib/copy";
import { editorialForListing, swatchesForSupplier } from "@/lib/media";
import { httpUrl, jsonForScript } from "@/lib/public-json";
import { ROLES } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SupplierPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supplier = await getSupplier(slug);
  if (!supplier) notFound();
  const role = ROLES.find((r) => r.id === supplier.role);
  const shots = swatchesForSupplier(supplier.slug);
  const cover = shots[0] ?? editorialForListing(supplier.role, supplier.categories);
  const place = placeLine(supplier);
  const site = httpUrl(supplier.website);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: supplier.name,
    url: site ?? undefined,
    address: place ?? undefined,
    description: specialtyLine(supplier),
  };
  return (
    <main className="wrap page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(jsonLd) }} />
      <p><Link className="text-link" href="/marketplace">Back to the directory</Link></p>
      <div className="supplier-hero">
        <div className="media tall"><img src={cover} alt="" /></div>
        <div>
          <p className="meta"><i />{standingLine(supplier.verification)}</p>
          <h1>{supplier.name}</h1>
          <p className="lede">{specialtyLine(supplier)}</p>
          <div className="spec-list">
            <div><span className="quiet">Role</span><span>{role?.label ?? supplier.role}</span></div>
            {place ? <div><span className="quiet">Location</span><span>{place}</span></div> : null}
            <div><span className="quiet">MOQ</span><span className="spec">{supplier.moq}</span></div>
            <div><span className="quiet">Lead time</span><span>{supplier.leadTime}</span></div>
            <div><span className="quiet">Terms</span><span>{supplier.terms}</span></div>
            <div><span className="quiet">Specialties</span><span>{supplier.specialties.join(", ") || "See the note above"}</span></div>
          </div>
          {site ? <p style={{ marginTop: 16 }}><a className="text-link" href={site} target="_blank" rel="noopener noreferrer">Visit the house site</a></p> : <p className="muted">No website was published with this listing.</p>}
          {supplier.phone ? <p>Phone {supplier.phone}</p> : null}
        </div>
      </div>
      <div style={{ marginTop: 28 }}>
        <SupplierActions slug={supplier.slug} name={supplier.name} />
      </div>
    </main>
  );
}
