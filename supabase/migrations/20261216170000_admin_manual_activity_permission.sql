-- Extend the existing permission model without replacing other dashboard permissions.
-- Registrations admins may enter manual activity; activity moderators may do so as well.
create or replace function public.has_event_admin_permission(p_permission text)
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $function$
  select public.is_event_super_admin()
  or exists (
    select 1 from public.event_admin_roles r
    where r.user_id = (select auth.uid())
      and (
        not exists(select 1 from auth.mfa_factors f where f.user_id=(select auth.uid()) and f.status='verified')
        or coalesce((select auth.jwt())->>'aal','aal1')='aal2'
      )
      and (
        (r.role_key='registration_admin' and p_permission in ('participants.read','registrations.manage','diplomas.manage','clubs.manage','analytics.read','audit.read','activities.submit_manual'))
        or (r.role_key='activity_moderator' and p_permission in ('participants.read','activities.read','activities.review','analytics.read','audit.read','activities.submit_manual'))
        or (r.role_key='support' and p_permission in ('support.read','support.manage','participants.read','analytics.read'))
        or (r.role_key='auditor' and p_permission in ('participants.read','activities.read','support.read','analytics.read','audit.read','system.read'))
        or (r.role_key='read_only' and p_permission in ('participants.read','activities.read','support.read','analytics.read','audit.read','system.read'))
      )
  );
$function$;
revoke all on function public.has_event_admin_permission(text) from public, anon;
grant execute on function public.has_event_admin_permission(text) to authenticated;
