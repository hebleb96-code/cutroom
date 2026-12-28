create table if not exists orders (
  id text primary key,
  session_id text not null,
  proposal_id text not null,
  job_id text not null,
  supplier_name text not null,
  title text not null,
  amount_cents integer not null,
  payment_mode text not null,
  status text not null default 'open',
  deposit_pct integer not null default 30,
  sample_pct integer not null default 40,
  bulk_pct integer not null default 30,
  created_at timestamptz not null default now()
);

create table if not exists order_milestones (
  id text primary key,
  order_id text not null,
  stage integer not null,
  title text not null,
  percent integer not null,
  amount_cents integer not null,
  fee_cents integer not null default 0,
  status text not null default 'scheduled',
  stripe_checkout_id text,
  funded_at timestamptz
);

create index if not exists orders_session_idx on orders (session_id);
create index if not exists order_milestones_order_idx on order_milestones (order_id);
