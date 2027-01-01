-- Restrict direct RPC execution of privileged trigger and membership helpers.
-- Trigger functions are invoked by PostgreSQL triggers, not directly by browser clients.
revoke all on function public.add_org_owner_membership() from public, anon, authenticated;
revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;

-- These SECURITY DEFINER helpers are required by RLS policies for signed-in users.
-- Keep them unavailable to anonymous users and grant only the authenticated role.
revoke all on function public.has_org_role(uuid, text[]) from public, anon;
grant execute on function public.has_org_role(uuid, text[]) to authenticated;

revoke all on function public.is_org_member(uuid) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated;
