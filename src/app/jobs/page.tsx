import { JobsClient } from "@/components/JobsClient";
import { sql } from "@/lib/db";
import { EDITORIAL } from "@/lib/media";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
  await ensureSeeded();
  const jobs = await sql<{
    id: string; title: string; stage: string; role_needed: string; garment_category: string; budget: string; moq: string; description: string; status: string;
  }>("select id, title, stage, role_needed, garment_category, budget, moq, description, status from jobs order by created_at desc");
  return (
    <main>
      <section className="page-hero">
        <img src={EDITORIAL.sewing} alt="Sewing floor with industrial machines and fabric bundles" />
        <div className="scrim" />
        <div className="wrap">
          <h1>The next manufacturing step</h1>
          <p className="lede">Post a stage-aware job. Studios and factories reply with itemized quotes. Compare them before you award the work.</p>
        </div>
      </section>
      <div className="wrap page">
        <JobsClient jobs={jobs} />
      </div>
    </main>
  );
}
