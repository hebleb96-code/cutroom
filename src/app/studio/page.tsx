import { ProposalCompare } from "@/components/ProposalCompare";
import { StudioClient } from "@/components/StudioClient";
import { ensureSeeded } from "@/lib/seed";
import { EDITORIAL } from "@/lib/media";

export const dynamic = "force-dynamic";

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ brief?: string }> }) {
  const params = await searchParams;
  await ensureSeeded();
  return (
    <main>
      <section className="page-hero">
        <img src={EDITORIAL.pattern} alt="Hands drafting a pattern with chalk and a ruler" />
        <div className="scrim" />
        <div className="wrap">
          <h1>The tech pack desk</h1>
          <p className="lede">A brief becomes a technical flat, a bill of materials, landed cost, and job drafts a factory can quote.</p>
        </div>
      </section>
      <div className="wrap page">
        <p className="quiet" style={{ marginBottom: 16 }}><a className="text-link" href="/estimator">Open the cost estimator</a> for garment, fabric, quantity, and region benchmarks.</p>
        <StudioClient initialBrief={params.brief ?? ""} />
        <ProposalCompare jobId="job-ht-bulk" title="HT-001 Signature House Hoodie" />
      </div>
    </main>
  );
}
