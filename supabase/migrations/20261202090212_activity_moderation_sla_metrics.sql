
create or replace function public.admin_activity_sla_metrics()
returns jsonb
language plpgsql
security invoker
set search_path=pg_catalog,public
as $$
declare result jsonb;
begin
 if not public.has_event_admin_permission('activities.read') then
  raise exception 'Nemaš dozvolu za pregled rokova moderacije.' using errcode='42501';
 end if;
 select jsonb_build_object(
  'pending_over_24h',(select count(*) from public.activity_submissions where review_status='pending' and created_at<=now()-interval '24 hours'),
  'pending_over_48h',(select count(*) from public.activity_submissions where review_status='pending' and created_at<=now()-interval '48 hours'),
  'average_review_hours',(select round(avg(extract(epoch from (reviewed_at-created_at))/3600)::numeric,1) from public.activity_submissions where reviewed_at is not null and reviewed_at>=created_at),
  'moderators',coalesce((select jsonb_agg(jsonb_build_object('moderator_id',reviewed_by,'reviewed_count',reviewed_count,'average_hours',average_hours) order by reviewed_count desc)
    from (select reviewed_by,count(*) as reviewed_count,round(avg(extract(epoch from (reviewed_at-created_at))/3600)::numeric,1) as average_hours
     from public.activity_submissions where reviewed_by is not null and reviewed_at is not null and reviewed_at>=created_at group by reviewed_by) x),'[]'::jsonb)
 ) into result;
 return result;
end $$;
revoke all on function public.admin_activity_sla_metrics() from public,anon;
grant execute on function public.admin_activity_sla_metrics() to authenticated;
