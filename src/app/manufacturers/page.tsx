import { CatalogPage } from "@/components/CatalogPage";

export const dynamic = "force-dynamic";

export default async function ManufacturersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <CatalogPage params={await searchParams} section="manufacturers" />;
}
