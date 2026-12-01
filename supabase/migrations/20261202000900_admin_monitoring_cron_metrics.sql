
create or replace function public.admin_control_centre_metrics()
returns jsonb language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_result jsonb;
begin
 if not public.has_event_admin_permission('system.read') then raise exception 'Nemaš ovlaštenje za tehnički nadzor.' using errcode='42501'; end if;
 select jsonb_build_object(
  'participants',(select count(*) from public.participants),
  'activities',(select count(*) from public.activity_submissions),
  'contacts',(select count(*) from public.contact_messages),
  'pending_activities',(select count(*) from public.activity_submissions where review_status='pending'),
  'failed_emails',(select count(*) from public.email_outbox where status='failed'),
  'queued_emails',(select count(*) from public.email_outbox where status='queued'),
  'oldest_queued_email_at',(select min(created_at) from public.email_outbox where status='queued'),
  'unissued_certificates',(select count(*) from public.participants p where p.registration_status='approved' and not p.achievement_approved and
     (select coalesce(sum(a.distance_km),0) from public.activity_submissions a where a.participant_id=p.id and a.review_status='approved' and a.activity_date between date '2026-12-15' and date '2027-01-03')>=4),
  'latest_activity_at',(select max(created_at) from public.activity_submissions),
  'latest_contact_at',(select max(created_at) from public.contact_messages),
  'latest_email_at',(select max(updated_at) from public.email_outbox),
  'cron_available',(to_regclass('cron.job') is not null),
  'cron_run_history_available',(to_regclass('cron.job_run_details') is not null)
 ) into v_result;
 return v_result;
end;
$$;
revoke all on function public.admin_control_centre_metrics() from public,anon;
grant execute on function public.admin_control_centre_metrics() to authenticated;
notify pgrst,'reload schema';
