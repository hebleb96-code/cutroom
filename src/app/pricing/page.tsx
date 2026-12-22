import { PricingClient } from "@/components/PricingClient";
import { EDITORIAL } from "@/lib/media";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const session = await requireSession();
  return (
    <main>
      <section className="page-hero">
        <img src={EDITORIAL.trims} alt="Zippers, buttons, labels, and thread on pattern paper" />
        <div className="scrim" />
        <div className="wrap">
          <h1>Plans you can cancel</h1>
          <p className="lede">Start free. Upgrade when you need exports, project rooms, or unlimited proposals. Cancel from the billing portal in one step.</p>
        </div>
      </section>
      <div className="wrap page">
        <p className="muted">This browser is on the {session.plan === "free" ? "free plan" : session.plan.replaceAll("_", " ")} with {session.connects} proposal connects. Paid plans and extra connects open only after Stripe confirms a payment.</p>
        <PricingClient plan={session.plan} connects={session.connects} />
      </div>
    </main>
  );
}
