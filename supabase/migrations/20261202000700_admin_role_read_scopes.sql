
-- Complete role-based read scopes and expose a single permission snapshot to the admin UI.
drop policy if exists "Admins can read participants" on public.participants;
create policy "Authorized admins can read participants" on public.participants for select to authenticated
using (public.has_event_admin_permission('participants.read'));

drop policy if exists "Admins can read activity submissions" on public.activity_submissions;
create policy "Activity viewers can read activity submissions" on public.activity_submissions for select to authenticated
using (public.has_event_admin_permission('activities.read'));

drop policy if exists "Event admins can read contact messages" on public.contact_messages;
create policy "Support viewers can read contact messages" on public.contact_messages for select to authenticated
using (public.has_event_admin_permission('support.read'));

drop policy if exists "Event admins can read admin audit logs" on public.admin_audit_logs;
create policy "Audit viewers can read admin audit logs" on public.admin_audit_logs for select to authenticated
using (public.has_event_admin_permission('audit.read'));

drop policy if exists "Event admins can read event checklist" on public.admin_event_checklist;
create policy "Super admins can read event checklist" on public.admin_event_checklist for select to authenticated
using (public.is_event_super_admin());

drop policy if exists "Event admins can insert event checklist" on public.admin_event_checklist;
create policy "Super admins can insert event checklist" on public.admin_event_checklist for insert to authenticated
with check (public.is_event_super_admin() and updated_by=(select auth.uid()));

drop policy if exists "Event admins read email outbox" on public.email_outbox;
create policy "Super admins read email outbox" on public.email_outbox for select to authenticated
using (public.is_event_super_admin());

drop policy if exists "Event admins read security events" on public.admin_security_events;
create policy "System viewers read security events" on public.admin_security_events for select to authenticated
using (public.has_event_admin_permission('system.read'));

drop policy if exists "Admins can read event admins" on public.event_admins;
create policy "Super admins can read event admins" on public.event_admins for select to authenticated
using (public.is_event_super_admin());

create or replace function public.admin_get_my_permissions()
returns jsonb language sql stable security definer set search_path=public,pg_temp
as $$
 select jsonb_build_object(
  'is_super_admin',public.is_event_super_admin(),
  'participants.read',public.has_event_admin_permission('participants.read'),
  'registrations.manage',public.has_event_admin_permission('registrations.manage'),
  'diplomas.manage',public.has_event_admin_permission('diplomas.manage'),
  'clubs.manage',public.has_event_admin_permission('clubs.manage'),
  'activities.read',public.has_event_admin_permission('activities.read'),
  'activities.review',public.has_event_admin_permission('activities.review'),
  'support.read',public.has_event_admin_permission('support.read'),
  'support.manage',public.has_event_admin_permission('support.manage'),
  'analytics.read',public.has_event_admin_permission('analytics.read'),
  'audit.read',public.has_event_admin_permission('audit.read'),
  'system.read',public.has_event_admin_permission('system.read')
 );
$$;
revoke all on function public.admin_get_my_permissions() from public,anon;
grant execute on function public.admin_get_my_permissions() to authenticated;
notify pgrst,'reload schema';
