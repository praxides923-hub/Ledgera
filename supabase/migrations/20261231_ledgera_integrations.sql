-- Ledgera integration foundation. Apply in a Supabase project.
create extension if not exists pgcrypto;
create table if not exists public.ledgera_connections (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 provider text not null check(provider ~ '^[a-z0-9_-]+$'),
 status text not null default 'not_connected' check(status in ('not_connected','authorized','error','revoked')),
 scopes text[] not null default '{}',
 updated_at timestamptz not null default now(),
 unique(owner_id,provider)
);
create table if not exists public.ledgera_commands (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 provider text not null,
 operation text not null,
 payload jsonb not null default '{}',
 status text not null default 'pending' check(status in ('pending','approved','completed','failed','rejected')),
 result jsonb,
 created_at timestamptz not null default now()
);
alter table public.ledgera_connections enable row level security;
alter table public.ledgera_commands enable row level security;
drop policy if exists ledgera_connections_owner on public.ledgera_connections;
create policy ledgera_connections_owner on public.ledgera_connections for select to authenticated using(owner_id=auth.uid());
drop policy if exists ledgera_commands_owner on public.ledgera_commands;
create policy ledgera_commands_owner on public.ledgera_commands for select to authenticated using(owner_id=auth.uid());
-- No browser insert/update policy: authenticated edge function owns writes.
revoke all on public.ledgera_connections, public.ledgera_commands from anon;
grant select on public.ledgera_connections, public.ledgera_commands to authenticated;
