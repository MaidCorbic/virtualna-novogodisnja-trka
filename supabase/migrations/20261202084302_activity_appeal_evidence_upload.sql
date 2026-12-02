drop policy if exists "Event admins can upload appeal evidence" on storage.objects;
create policy "Event admins can upload appeal evidence" on storage.objects for insert to authenticated
 with check (bucket_id='activity-proofs' and public.is_event_admin());

create or replace function public.admin_activity_trends(p_from date default date '2026-12-15',p_to date default date '2027-01-03')
returns jsonb language plpgsql stable security invoker set search_path=public,pg_temp as $function$
declare result jsonb;
begin
 if auth.uid() is null or not (public.has_event_admin_permission('activities.read') or public.has_event_admin_permission('analytics.read')) then
  raise exception 'Administrator access required' using errcode='42501';
 end if;
 if p_from is null or p_to is null or p_to<p_from or p_to-p_from>366 then raise exception 'Neispravan period analize.'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('activity_date',d.day::date,'total',coalesce(a.total,0),'km',coalesce(a.km,0),
  'pending',coalesce(a.pending,0),'approved',coalesce(a.approved,0),'rejected',coalesce(a.rejected,0)) order by d.day),'[]'::jsonb)
 into result from generate_series(p_from,p_to,interval '1 day') d(day)
 left join (select activity_date,count(*) total,coalesce(sum(distance_km),0) km,
  count(*) filter(where review_status='pending') pending,count(*) filter(where review_status='approved') approved,
  count(*) filter(where review_status='rejected') rejected from public.activity_submissions
  where activity_date between p_from and p_to group by activity_date) a on a.activity_date=d.day::date;
 return result;
end;$function$;
revoke all on function public.admin_activity_trends(date,date) from public,anon;
grant execute on function public.admin_activity_trends(date,date) to authenticated;
