-- Fix protect_profile_privileged_columns to run as SECURITY INVOKER (005_fix_profile_trigger_security.sql)
-- Previously SECURITY DEFINER caused current_user to evaluate as 'postgres', bypassing the guard.

create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if current_user in ('postgres', 'supabase_admin')
     or current_setting('role', true) = 'service_role' then
    return new;
  end if;

  if not public.is_admin_or_mod(auth.uid()) then
    if new.is_restricted is distinct from old.is_restricted
      or new.is_demo is distinct from old.is_demo
      or new.kbu_email_verified is distinct from old.kbu_email_verified
      or new.id is distinct from old.id
      or new.created_at is distinct from old.created_at then
      raise exception 'Forbidden: cannot modify protected profile fields';
    end if;
  end if;

  return new;
end;
$$;
