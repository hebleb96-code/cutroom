import { FabricAdvisor } from "@/components/FabricAdvisor";
import { EDITORIAL } from "@/lib/media";

export const dynamic = "force-dynamic";

export default function AdvisorPage() {
  return (
    <main>
      <section className="page-hero">
        <img src={EDITORIAL.bolts} alt="Rolled fabric bolts in a mill" />
        <div className="scrim" />
        <div className="wrap">
          <h1>Fabric advisor</h1>
          <p className="lede">Describe the garment, add a photo, or do both. The desk matches cloth and suppliers from the CutRoom catalog.</p>
        </div>
      </section>
      <div className="wrap page">
        <FabricAdvisor />
      </div>
    </main>
  );
}
