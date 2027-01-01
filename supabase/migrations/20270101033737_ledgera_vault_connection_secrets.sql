-- Store provider credentials in Supabase Vault, never in client-readable tables.
-- The mapping table and all secret access functions are restricted to service_role.
create table public.ledgera_connection_secret_refs (
  connection_id uuid primary key
    references public.ledgera_connections(id) on delete cascade,
  vault_secret_id uuid not null unique
    references vault.secrets(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.ledgera_connection_secret_refs enable row level security;
revoke all on table public.ledgera_connection_secret_refs from public, anon, authenticated, service_role;

create or replace function public.ledgera_store_connection_secret(
  p_connection_id uuid,
  p_owner_id uuid,
  p_secret jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_owner uuid;
  v_old_secret_id uuid;
  v_new_secret_id uuid;
begin
  if p_secret is null or jsonb_typeof(p_secret) <> 'object' then
    raise exception 'Credential payload must be a JSON object';
  end if;
  if octet_length(p_secret::text) > 32768 then
    raise exception 'Credential payload is too large';
  end if;

  select c.owner_id into v_owner
    from public.ledgera_connections c
   where c.id = p_connection_id
   for update;

  if not found or v_owner is distinct from p_owner_id then
    raise exception 'Connection not found';
  end if;

  select r.vault_secret_id into v_old_secret_id
    from public.ledgera_connection_secret_refs r
   where r.connection_id = p_connection_id
   for update;

  v_new_secret_id := vault.create_secret(
    p_secret::text,
    null,
    'Ledgera encrypted provider credential payload',
    null
  );

  insert into public.ledgera_connection_secret_refs(connection_id, vault_secret_id)
  values (p_connection_id, v_new_secret_id)
  on conflict (connection_id)
  do update set vault_secret_id = excluded.vault_secret_id, created_at = now();

  if v_old_secret_id is not null then
    delete from vault.secrets where id = v_old_secret_id;
  end if;

  return v_new_secret_id;
end;
$function$;

create or replace function public.ledgera_get_connection_secret(
  p_connection_id uuid,
  p_owner_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_secret jsonb;
begin
  select d.decrypted_secret::jsonb into v_secret
    from public.ledgera_connections c
    join public.ledgera_connection_secret_refs r on r.connection_id = c.id
    join vault.decrypted_secrets d on d.id = r.vault_secret_id
   where c.id = p_connection_id and c.owner_id = p_owner_id;

  if not found then
    raise exception 'Connection credentials not found';
  end if;
  return v_secret;
end;
$function$;

create or replace function public.ledgera_delete_connection_secret(
  p_connection_id uuid,
  p_owner_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_secret_id uuid;
begin
  select r.vault_secret_id into v_secret_id
    from public.ledgera_connections c
    join public.ledgera_connection_secret_refs r on r.connection_id = c.id
   where c.id = p_connection_id and c.owner_id = p_owner_id
   for update of c, r;

  if not found then
    return;
  end if;

  delete from vault.secrets where id = v_secret_id;

  update public.ledgera_connections
     set status = 'revoked', scopes = '{}'::text[], updated_at = now()
   where id = p_connection_id and owner_id = p_owner_id;
end;
$function$;

revoke all on function public.ledgera_store_connection_secret(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.ledgera_get_connection_secret(uuid, uuid) from public, anon, authenticated;
revoke all on function public.ledgera_delete_connection_secret(uuid, uuid) from public, anon, authenticated;

grant execute on function public.ledgera_store_connection_secret(uuid, uuid, jsonb) to service_role;
grant execute on function public.ledgera_get_connection_secret(uuid, uuid) to service_role;
grant execute on function public.ledgera_delete_connection_secret(uuid, uuid) to service_role;
