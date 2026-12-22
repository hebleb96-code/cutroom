import Link from "next/link";

export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const params = await searchParams;
  const names: Record<string, string> = {
    brand_starter: "Brand Starter",
    brand_studio: "Brand Studio",
    supply_pro: "Supply Pro",
    verified_factory: "Verified Factory",
    connects_20: "20 Proposal Connects",
    connects_50: "50 Proposal Connects",
  };
  return (
    <main className="wrap page">
      <p className="preview-note">Checkout unavailable</p>
      <h1>Payment is not confirmed</h1>
      <p className="lede">
        {names[params.plan ?? ""] ?? "This plan"} stays closed until Stripe is connected and a payment is confirmed.
        This browser stays on the free plan. No paid tier or extra connects are granted here.
      </p>
      <p><Link className="text-link" href="/pricing">Back to pricing</Link></p>
    </main>
  );
}
