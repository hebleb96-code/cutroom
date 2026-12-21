import { notFound } from "next/navigation";
import { ProjectRoom } from "@/components/ProjectRoom";
import { sql } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { STAGES } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const { id } = await params;
  const projects = await sql<{ id: string; title: string; brief: string; current_stage: number; path_type: string; target_moq: number; garment_type: string }>(
    "select id, title, brief, current_stage, path_type, target_moq, garment_type from projects where id = $1",
    [id],
  );
  if (!projects[0]) notFound();
  const milestones = await sql<{ id: string; stage: number; title: string; amount_cents: number; escrow_status: string; checklist: { item: string; done: boolean }[] | string }>(
    "select id, stage, title, amount_cents, escrow_status, checklist from milestones where project_id = $1 order by stage",
    [id],
  );
  return (
    <main className="wrap page">
      <h1>{projects[0].title}</h1>
      <p className="lede">{projects[0].brief}</p>
      <p className="spec">{projects[0].path_type} · {projects[0].target_moq} units · now on stage {projects[0].current_stage}</p>
      <div className="stage-board">
        {STAGES.map((stage) => (
          <span key={stage.n} className={stage.n === projects[0].current_stage ? "on" : ""}>{stage.name}</span>
        ))}
      </div>
      <ProjectRoom projectId={id} milestones={milestones.map((m) => ({
        ...m,
        checklist: typeof m.checklist === "string" ? JSON.parse(m.checklist) : m.checklist,
      }))} />
    </main>
  );
}
