alter table sessions add column if not exists billing_confirmed boolean not null default false;

create table if not exists stripe_checkouts (
  id text primary key,
  session_id text not null,
  plan text not null,
  applied_at timestamptz not null default now()
);
