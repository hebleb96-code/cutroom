import { ClaimForm } from "@/components/ClaimForm";
import { EDITORIAL } from "@/lib/media";

export const dynamic = "force-dynamic";

export default function ClaimPage() {
  return (
    <main>
      <section className="page-hero">
        <img src={EDITORIAL.sewing} alt="Sewing floor ready for a production run" />
        <div className="scrim" />
        <div className="wrap">
          <h1>List / Claim Your Factory</h1>
          <p className="lede">Founding Partner offer for factories and fabric houses: 90 days free, then $49/mo Supply Pro or $149/mo Verified Factory.</p>
        </div>
      </section>
      <div className="wrap page">
        <section className="ticket" style={{ marginBottom: 22 }}>
          <h2>Founding Partner</h2>
          <p>90 days free. After that, Supply Pro is $49/mo and Verified Factory is $149/mo. Both keep a 0% transaction commission.</p>
          <p>Pre-qualified brand briefs arrive with fabric picks and estimated budgets already attached.</p>
          <p className="small muted">Paid plans open only after Stripe confirms a payment. Claiming a profile does not start a paid plan.</p>
        </section>
        <ClaimForm />
      </div>
    </main>
  );
}
