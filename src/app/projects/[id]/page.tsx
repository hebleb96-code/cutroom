import { notFound } from "next/navigation";
import { OrderList } from "@/components/OrderList";
import { ProjectRoom } from "@/components/ProjectRoom";
import { ProposalCompare } from "@/components/ProposalCompare";
import { sql } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { requireSession } from "@/lib/session";
import { STAGES } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const session = await requireSession();
  const { id } = await params;
  const projects = await sql<{ id: string; title: string; brief: string; current_stage: number; path_type: string; target_moq: number; garment_type: string; session_id: string | null }>(
    "select id, title, brief, current_stage, path_type, target_moq, garment_type, session_id from projects where id = $1",
    [id],
  );
  if (!projects[0]) notFound();
  const project = projects[0];
  const ownProject = !project.session_id || project.session_id === session.id;
  const milestones = await sql<{ id: string; stage: number; title: string; amount_cents: number; escrow_status: string; checklist: { item: string; done: boolean }[] | string }>(
    "select id, stage, title, amount_cents, escrow_status, checklist from milestones where project_id = $1 order by stage",
    [id],
  );
  const notes = ownProject && !project.session_id
    ? await sql<{ milestone_id: string; escrow_status: string; checklist: { item: string; done: boolean }[] | string }>(
      "select milestone_id, escrow_status, checklist from milestone_notes where session_id = $1",
      [session.id],
    )
    : [];
  const progress = ownProject && !project.session_id
    ? await sql<{ current_stage: number }>("select current_stage from project_progress where session_id = $1 and project_id = $2", [session.id, id])
    : [];
  const noteById = new Map(notes.map((note) => [note.milestone_id, note]));
  const currentStage = progress[0]?.current_stage ?? project.current_stage;
  return (
    <main className="wrap page">
      <h1>{project.title}</h1>
      <p className="lede">{project.brief}</p>
      <p className="spec">{project.path_type} · {project.target_moq} units · now on stage {currentStage}</p>
      <div className="stage-board">
        {STAGES.map((stage) => (
          <span key={stage.n} className={stage.n === currentStage ? "on" : ""}>{stage.name}</span>
        ))}
      </div>
      {id === "ht-001" ? <ProposalCompare jobId="job-ht-bulk" title={project.title} /> : null}
      <OrderList />
      <ProjectRoom canEdit={ownProject} projectId={id} milestones={milestones.map((m) => {
        const note = noteById.get(m.id);
        const checklist = note?.checklist ?? m.checklist;
        return {
          ...m,
          escrow_status: note?.escrow_status ?? m.escrow_status,
          checklist: typeof checklist === "string" ? JSON.parse(checklist) : checklist,
        };
      })} />
    </main>
  );
}
