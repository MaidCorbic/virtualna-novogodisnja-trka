
-- Tighten Admin Control Center 3.0 permission boundaries and align dashboard totals with the event window.
create or replace function public.guard_participant_admin_updates()
returns trigger language plpgsql security definer set search_path=public,pg_temp
as $$
begin
 if new.registration_status is distinct from old.registration_status
    or new.full_name is distinct from old.full_name
    or new.email is distinct from old.email
    or new.city is distinct from old.city
    or new.country is distinct from old.country
    or new.age is distinct from old.age
    or new.gender is distinct from old.gender
    or new.is_minor is distinct from old.is_minor
    or new.guardian_name is distinct from old.guardian_name
    or new.guardian_email is distinct from old.guardian_email
    or new.guardian_consent is distinct from old.guardian_consent
    or new.privacy_consent is distinct from old.privacy_consent
    or new.rules_consent is distinct from old.rules_consent
    or new.motivation_message is distinct from old.motivation_message
    or new.public_name_consent is distinct from old.public_name_consent then
   if not public.has_event_admin_permission('registrations.manage') then
     raise exception 'Nemaš ovlaštenje za uređivanje registracijskih i ličnih podataka.' using errcode='42501';
   end if;
 end if;
 if new.achievement_approved is distinct from old.achievement_approved
    or new.achievement_approved_at is distinct from old.achievement_approved_at
    or new.achievement_approved_by is distinct from old.achievement_approved_by then
   if not public.has_event_admin_permission('diplomas.manage') then
     raise exception 'Nemaš ovlaštenje za upravljanje diplomama.' using errcode='42501';
   end if;
 end if;
 if new.club_name is distinct from old.club_name
    and not public.has_event_admin_permission('clubs.manage') then
   raise exception 'Nemaš ovlaštenje za uređivanje klubova.' using errcode='42501';
 end if;
 return new;
end;
$$;
revoke all on function public.guard_participant_admin_updates() from public,anon,authenticated;

create or replace function public.admin_dashboard_summary()
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp
as $$
declare result jsonb;
begin
 if not public.is_event_admin() then raise exception 'Administrator access required'; end if;
 select jsonb_build_object(
  'participants_total',(select count(*) from public.participants),
  'participants_pending',(select count(*) from public.participants where registration_status='pending'),
  'participants_approved',(select count(*) from public.participants where registration_status='approved'),
  'activities_total',(select count(*) from public.activity_submissions),
  'activities_pending',(select count(*) from public.activity_submissions where review_status='pending'),
  'activities_approved',(select count(*) from public.activity_submissions where review_status='approved'),
  'approved_km',(select coalesce(sum(a.distance_km),0) from public.activity_submissions a join public.participants p on p.id=a.participant_id where a.review_status='approved' and p.registration_status='approved' and a.activity_date between date '2026-12-15' and date '2027-01-03'),
  'finishers',(select count(*) from (select a.participant_id from public.activity_submissions a join public.participants p on p.id=a.participant_id where p.registration_status='approved' and a.review_status='approved' and a.activity_date between date '2026-12-15' and date '2027-01-03' group by a.participant_id having sum(a.distance_km)>=4) f),
  'contact_total',(select count(*) from public.contact_messages),
  'contact_new',(select count(*) from public.contact_messages where coalesce(status,'new')='new'),
  'problem_reports',(select count(*) from public.contact_messages where category='problem'),
  'clubs_total',(select count(distinct lower(trim(club_name))) from public.participants where registration_status='approved' and nullif(trim(club_name),'') is not null),
  'club_members',(select count(*) from public.participants where registration_status='approved' and nullif(trim(club_name),'') is not null),
  'registration_daily',(select coalesce(jsonb_agg(jsonb_build_object('day',d.day,'count',d.count) order by d.day),'[]'::jsonb) from (select (created_at at time zone 'Europe/Sarajevo')::date as day,count(*) as count from public.participants where created_at >= now()-interval '14 days' group by 1) d),
  'activity_by_type',(select coalesce(jsonb_agg(jsonb_build_object('type',a.activity_type,'km',a.km) order by a.km desc),'[]'::jsonb) from (select s.activity_type,sum(s.distance_km) as km from public.activity_submissions s join public.participants p on p.id=s.participant_id where s.review_status='approved' and p.registration_status='approved' and s.activity_date between date '2026-12-15' and date '2027-01-03' group by s.activity_type) a)
 ) into result;
 return result;
end;
$$;
revoke all on function public.admin_dashboard_summary() from public,anon;
grant execute on function public.admin_dashboard_summary() to authenticated;

create or replace function public.admin_list_assignable_users()
returns table(user_id uuid,email text)
language sql stable security definer set search_path=public,pg_temp
as $$
 select u.id,u.email from auth.users u
 where public.has_event_admin_permission('support.manage') and (
  exists(select 1 from public.event_admins ea where ea.user_id=u.id)
  or exists(select 1 from public.event_admin_roles r where r.user_id=u.id)
 )
 order by u.email;
$$;
revoke all on function public.admin_list_assignable_users() from public,anon;
grant execute on function public.admin_list_assignable_users() to authenticated;

drop policy if exists "Event admins retry email outbox" on public.email_outbox;
create policy "Super admins retry email outbox" on public.email_outbox for update to authenticated
using (public.is_event_super_admin()) with check (public.is_event_super_admin());

drop policy if exists "Event admins can update event checklist" on public.admin_event_checklist;
create policy "Super admins can update event checklist" on public.admin_event_checklist for update to authenticated
using (public.is_event_super_admin())
with check (public.is_event_super_admin() and updated_by=(select auth.uid()));

create index if not exists contact_messages_assigned_to_idx on public.contact_messages(assigned_to);
create index if not exists event_admin_roles_assigned_by_idx on public.event_admin_roles(assigned_by);
create index if not exists participant_certificates_issued_by_idx on public.participant_certificates(issued_by);
create index if not exists participant_certificates_revoked_by_idx on public.participant_certificates(revoked_by);

revoke all on function public.is_event_super_admin() from public,anon;
revoke all on function public.has_event_admin_permission(text) from public,anon;
revoke all on function public.is_event_admin() from public,anon;
grant execute on function public.is_event_super_admin(),public.has_event_admin_permission(text),public.is_event_admin() to authenticated;
notify pgrst,'reload schema';
