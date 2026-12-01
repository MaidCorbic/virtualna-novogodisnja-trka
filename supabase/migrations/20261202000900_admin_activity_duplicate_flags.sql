create or replace function public.admin_activity_duplicate_flags(p_activity_ids uuid[])
returns table(activity_id uuid,is_duplicate boolean)
language plpgsql stable security invoker set search_path=public,pg_temp as $$
begin
 if not public.is_event_admin() then raise exception 'Administrator access required'; end if;
 return query
 select a.id,exists(select 1 from public.activity_submissions other
  where other.id<>a.id and other.participant_id=a.participant_id and other.activity_date=a.activity_date
   and other.activity_type=a.activity_type and other.distance_km=a.distance_km)
 from public.activity_submissions a where a.id=any(coalesce(p_activity_ids,'{}'::uuid[]));
end $$;
revoke all on function public.admin_activity_duplicate_flags(uuid[]) from public,anon;
grant execute on function public.admin_activity_duplicate_flags(uuid[]) to authenticated;