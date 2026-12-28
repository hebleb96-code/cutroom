alter table proposals add column if not exists sample_cost text;
alter table proposals add column if not exists capabilities text;

create table if not exists profile_claims (
  id text primary key,
  session_id text not null,
  name text not null,
  role text not null,
  profile_url text,
  location text not null,
  phone text,
  capabilities text,
  moq text,
  status text not null default 'queued',
  created_at timestamptz not null default now()
);

create table if not exists proposal_decisions (
  session_id text not null,
  proposal_id text not null,
  state text not null,
  updated_at timestamptz not null default now(),
  primary key (session_id, proposal_id)
);

create index if not exists profile_claims_session_idx on profile_claims (session_id);
