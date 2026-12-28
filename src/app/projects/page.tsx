import Link from "next/link";
import { sql } from "@/lib/db";
import { EDITORIAL } from "@/lib/media";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  await ensureSeeded();
  const projects = await sql<{ id: string; title: string; brief: string; current_stage: number; path_type: string; target_moq: number }>(
    "select id, title, brief, current_stage, path_type, target_moq from projects order by created_at desc",
  );
  return (
    <main>
      <section className="page-hero">
        <img src={EDITORIAL.hero} alt="Cutting table prepared for a production run" />
        <div className="scrim" />
        <div className="wrap">
          <h1>Project rooms</h1>
          <p className="lede">One garment, ten stages, and the gates that have to clear before bulk.</p>
        </div>
      </section>
      <div className="wrap page">
        {projects.map((project) => (
          <Link key={project.id} href={`/projects/${project.id}`} className="project-row">
            <img src={EDITORIAL.sample} alt="" />
            <div>
              <p className="spec small">Stage {project.current_stage} · {project.path_type}</p>
              <h2>{project.title}</h2>
              <p>{project.brief}</p>
              <p className="spec small">MOQ {project.target_moq}</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
