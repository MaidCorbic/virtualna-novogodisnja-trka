create or replace function public.admin_participant_activity_stats(p_participant_ids uuid[])
returns table(participant_id uuid, activity_count bigint, approved_km numeric)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $function$
declare
  settings public.event_control_settings%rowtype;
begin
  if not public.has_event_admin_permission('participants.read') then
    raise exception 'Nemaš ovlaštenje za pregled učesnika.' using errcode='42501';
  end if;

  select ecs.*
    into settings
    from public.event_control_settings as ecs
   where ecs.id = true;

  if not found then
    raise exception 'Postavke događaja nisu dostupne.';
  end if;

  return query
  select
    p.id,
    count(a.id) filter (where a.id is not null),
    coalesce(
      sum(a.distance_km) filter (
        where a.review_status = 'approved'
          and a.activity_date between settings.event_start_date and settings.event_end_date
      ),
      0
    )
  from public.participants as p
  left join public.activity_submissions as a on a.participant_id = p.id
  where p.id = any(coalesce(p_participant_ids, '{}'::uuid[]))
  group by p.id;
end;
$function$;

revoke all on function public.admin_participant_activity_stats(uuid[]) from public, anon;
grant execute on function public.admin_participant_activity_stats(uuid[]) to authenticated;
notify pgrst, 'reload schema';