alter table sessions add column if not exists token_hash text;
create unique index if not exists sessions_token_hash_idx on sessions (token_hash);

create table if not exists milestone_notes (
  session_id text not null,
  milestone_id text not null,
  checklist jsonb not null,
  escrow_status text not null,
  primary key (session_id, milestone_id)
);

create table if not exists project_progress (
  session_id text not null,
  project_id text not null,
  current_stage integer not null,
  primary key (session_id, project_id)
);

create table if not exists usage_windows (
  session_id text not null,
  bucket text not null,
  window_start timestamptz not null default now(),
  hits integer not null default 0,
  primary key (session_id, bucket)
);
