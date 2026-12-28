import { CatalogPage } from "@/components/CatalogPage";

export const dynamic = "force-dynamic";

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const makerRole = ["pattern_makers", "graders", "sample_makers", "fpp", "cmt", "finishing"].includes(params.role ?? "");
  const section = params.tab === "designers" || params.section === "designers" || params.role === "designers"
    ? "designers"
    : params.tab === "manufacturers" || params.section === "manufacturers" || makerRole
      ? "manufacturers"
      : "fabrics";
  return <CatalogPage params={params} section={section} />;
}
