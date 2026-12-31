-- Ledgera database foundation (Phase 1)
-- Run this once in Supabase Dashboard -> SQL Editor -> New query.
-- Safe to re-run: tables, indexes, policies and triggers are guarded where practical.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  owner_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.org_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'worker', 'client')),
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  description text,
  status text not null default 'requested'
    check (status in ('requested', 'planned', 'in_progress', 'review', 'completed', 'blocked', 'cancelled')),
  created_by uuid not null references auth.users(id) on delete restrict,
  client_user_id uuid references auth.users(id) on delete set null,
  assigned_to uuid references auth.users(id) on delete set null,
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists org_members_user_idx on public.org_members(user_id);
create index if not exists tasks_org_created_idx on public.tasks(organization_id, created_at desc);
create index if not exists tasks_client_idx on public.tasks(client_user_id);
create index if not exists tasks_assigned_idx on public.tasks(assigned_to);

create or replace function public.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.org_members m
    where m.organization_id = p_org_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_org_role(p_org_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.org_members m
    where m.organization_id = p_org_id
      and m.user_id = (select auth.uid())
      and m.role = any(p_roles)
  );
$$;

create or replace function public.add_org_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.org_members (organization_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (organization_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists organizations_add_owner on public.organizations;
create trigger organizations_add_owner
after insert on public.organizations
for each row execute function public.add_org_owner_membership();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists auth_user_created_profile on auth.users;
create trigger auth_user_created_profile
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.org_members enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
for select to authenticated using (id = (select auth.uid()));

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
for insert to authenticated with check (id = (select auth.uid()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
for update to authenticated using (id = (select auth.uid()))
with check (id = (select auth.uid()));

drop policy if exists "organizations_select_members" on public.organizations;
create policy "organizations_select_members" on public.organizations
for select to authenticated using (public.is_org_member(id));

drop policy if exists "organizations_insert_as_owner" on public.organizations;
create policy "organizations_insert_as_owner" on public.organizations
for insert to authenticated with check (owner_id = (select auth.uid()));

drop policy if exists "organizations_update_owner" on public.organizations;
create policy "organizations_update_owner" on public.organizations
for update to authenticated using (public.has_org_role(id, array['owner']))
with check (public.has_org_role(id, array['owner']));

drop policy if exists "org_members_select_self_or_owner" on public.org_members;
create policy "org_members_select_self_or_owner" on public.org_members
for select to authenticated using (
  user_id = (select auth.uid()) or public.has_org_role(organization_id, array['owner'])
);

drop policy if exists "org_members_insert_owner_invites" on public.org_members;
create policy "org_members_insert_owner_invites" on public.org_members
for insert to authenticated with check (
  role in ('worker', 'client')
  and public.has_org_role(organization_id, array['owner'])
);

drop policy if exists "org_members_update_owner" on public.org_members;
create policy "org_members_update_owner" on public.org_members
for update to authenticated using (public.has_org_role(organization_id, array['owner']))
with check (
  role in ('worker', 'client')
  and public.has_org_role(organization_id, array['owner'])
);

drop policy if exists "org_members_delete_owner" on public.org_members;
create policy "org_members_delete_owner" on public.org_members
for delete to authenticated using (
  user_id <> (select auth.uid())
  and public.has_org_role(organization_id, array['owner'])
);

drop policy if exists "tasks_select_by_role" on public.tasks;
create policy "tasks_select_by_role" on public.tasks
for select to authenticated using (
  public.has_org_role(organization_id, array['owner', 'worker'])
  or (public.has_org_role(organization_id, array['client'])
      and client_user_id = (select auth.uid()))
);

drop policy if exists "tasks_insert_member_request" on public.tasks;
create policy "tasks_insert_member_request" on public.tasks
for insert to authenticated with check (
  (
    public.has_org_role(organization_id, array['owner', 'worker'])
    and created_by = (select auth.uid())
  )
  or
  (
    public.has_org_role(organization_id, array['client'])
    and created_by = (select auth.uid())
    and client_user_id = (select auth.uid())
    and status = 'requested'
  )
);

drop policy if exists "tasks_update_owner_worker" on public.tasks;
create policy "tasks_update_owner_worker" on public.tasks
for update to authenticated using (
  public.has_org_role(organization_id, array['owner', 'worker'])
) with check (
  public.has_org_role(organization_id, array['owner', 'worker'])
);

drop policy if exists "tasks_delete_owner_only" on public.tasks;
create policy "tasks_delete_owner_only" on public.tasks
for delete to authenticated using (
  public.has_org_role(organization_id, array['owner'])
);

grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.organizations to authenticated;
grant select, insert, update, delete on public.org_members to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
