alter table suppliers add column if not exists photos jsonb not null default '[]'::jsonb;
