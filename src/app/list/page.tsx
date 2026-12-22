import { ListStudioForm } from "@/components/ListStudioForm";
import { EDITORIAL } from "@/lib/media";

export default function ListPage() {
  return (
    <main>
      <section className="page-hero">
        <img src={EDITORIAL.pattern} alt="Pattern drafting table" />
        <div className="scrim" />
        <div className="wrap">
          <h1>List your studio</h1>
          <p className="lede">New listings stay unverified until a direct source is checked. Submit only contact details you control.</p>
        </div>
      </section>
      <div className="wrap page">
        <ListStudioForm />
      </div>
    </main>
  );
}
