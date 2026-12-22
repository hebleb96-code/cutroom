create table if not exists sessions (
  id text primary key,
  plan text not null default 'free',
  audience text not null default 'brand',
  connects integer not null default 10,
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

create table if not exists suppliers (
  slug text primary key,
  name text not null,
  role text not null,
  roles jsonb not null default '[]'::jsonb,
  categories jsonb not null default '[]'::jsonb,
  specialties jsonb not null default '[]'::jsonb,
  location text,
  country text,
  website text,
  phone text,
  moq text,
  lead_time text,
  terms text,
  description text,
  source text,
  source_url text,
  verification text not null,
  verification_label text not null,
  cloth_hunt boolean not null default false,
  owner_session text,
  created_at timestamptz not null default now()
);

create table if not exists fabrics (
  id text primary key,
  name text not null,
  url text not null,
  image text,
  price_snapshot text,
  note text,
  supplier_host text,
  supplier_slug text,
  fiber_hint text,
  archive boolean not null default false,
  slate_dress boolean not null default false,
  verification text not null default 'verified_direct'
);

create table if not exists trims (
  id text primary key,
  name text not null,
  url text not null,
  category text,
  supplier_host text,
  supplier_slug text,
  slate_dress boolean not null default false,
  verification text not null default 'verified_direct'
);

create table if not exists shortlists (
  session_id text not null,
  supplier_slug text not null,
  created_at timestamptz not null default now(),
  primary key (session_id, supplier_slug)
);

create table if not exists jobs (
  id text primary key,
  session_id text,
  title text not null,
  stage text not null,
  role_needed text not null,
  garment_category text,
  budget text,
  moq text,
  description text,
  tech_pack text,
  milestones text,
  status text not null default 'open',
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists proposals (
  id text primary key,
  job_id text not null,
  session_id text,
  supplier_name text not null,
  unit_price text,
  project_quote text,
  sample_lead_days integer,
  bulk_lead_days integer,
  moq text,
  pitch text,
  created_at timestamptz not null default now()
);

create table if not exists projects (
  id text primary key,
  session_id text,
  title text not null,
  brief text,
  garment_type text,
  current_stage integer not null default 1,
  target_moq integer,
  path_type text,
  plan_json jsonb,
  created_at timestamptz not null default now()
);

create table if not exists milestones (
  id text primary key,
  project_id text not null,
  stage integer not null,
  title text not null,
  amount_cents integer not null default 0,
  escrow_status text not null default 'held',
  proof text,
  checklist jsonb not null default '[]'::jsonb,
  released_at timestamptz
);

create table if not exists inquiries (
  id text primary key,
  session_id text,
  supplier_slug text not null,
  kind text not null,
  message text,
  created_at timestamptz not null default now()
);

create index if not exists suppliers_role_idx on suppliers (role);
create index if not exists suppliers_country_idx on suppliers (country);
create index if not exists suppliers_verification_idx on suppliers (verification);
create index if not exists jobs_status_idx on jobs (status);
create index if not exists proposals_job_idx on proposals (job_id);
create index if not exists milestones_project_idx on milestones (project_id);
