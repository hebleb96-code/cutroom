import { PreviewCheckout } from "@/components/PreviewCheckout";

export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const params = await searchParams;
  return (
    <main className="wrap page">
      <p className="preview-note">Preview checkout</p>
      <h1>Confirm this plan</h1>
      <p className="lede">No card is charged. Confirming updates this browser session so the paid desk can be tried.</p>
      <PreviewCheckout plan={params.plan ?? ""} />
    </main>
  );
}
