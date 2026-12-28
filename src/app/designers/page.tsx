import { CatalogPage } from "@/components/CatalogPage";

export const dynamic = "force-dynamic";

export default async function DesignersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <CatalogPage params={await searchParams} section="designers" />;
}
