import { catalogStats } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  const stats = await catalogStats();
  const body = `# CutRoom

CutRoom is a garment manufacturing marketplace and production workspace. Brands describe a garment, generate a tech pack, BOM, and RFQs, then hire designers, mills, pattern rooms, sample makers, CMT factories, or full-package manufacturers.

## What CutRoom is
- Tool-first garment planning: /studio
- Garment cost estimator: /estimator
- Fabric advisor for cloth and supplier choice: /advisor
- 10-role supplier and talent directory: /marketplace
- Stage-aware job board: /jobs
- Project rooms with milestone gates: /projects
- Manufacturing playbook and materials library: /learn
- Pricing: /pricing

## Catalog
- Directory listings: ${stats.suppliers}
- Cloth Hunt verified direct suppliers: ${stats.verifiedDirect}
- Cloth Hunt fabrics: ${stats.fabrics}
- Cloth Hunt trims: ${stats.trims}

## Verification
- Verified Direct: Cloth Hunt listings with a preserved supplier or product URL.
- Public Registry: sourcing-directory listings with a cited public source and fuller details.
- Unverified: public-registry names with limited published details, or self-listed studios.

## Key pages
- /
- /studio
- /estimator
- /advisor
- /marketplace
- /jobs
- /projects
- /learn
- /claim
- /pricing
- /llms.txt
- /sitemap.xml

CutRoom does not invent supplier phone numbers or websites. Confirm MOQ, stock, and certifications with the supplier.
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
