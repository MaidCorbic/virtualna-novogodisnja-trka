create or replace function public.is_event_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.event_admins
    where user_id = (select auth.uid())
  )
  and (
    not exists (
      select 1 from auth.mfa_factors
      where user_id = (select auth.uid()) and status = 'verified'
    )
    or coalesce((select auth.jwt())->>'aal','aal1') = 'aal2'
  );
$$;