create or replace function public.admin_diploma_candidates()
returns table(
  id uuid,
  participant_code text,
  full_name text,
  achievement_approved boolean,
  approved_km numeric,
  certificate_number text,
  certificate_revoked_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $function$
declare
  settings public.event_control_settings%rowtype;
begin
  if not public.has_event_admin_permission('diplomas.manage') then
    raise exception 'Nemaš ovlaštenje za pregled kandidata za diplome.' using errcode='42501';
  end if;

  -- "id" is also an OUT parameter in RETURNS TABLE; qualify the settings PK.
  select ecs.*
    into settings
    from public.event_control_settings as ecs
   where ecs.id = true;

  if not found then
    raise exception 'Postavke događaja nisu dostupne.';
  end if;

  return query
  with approved_distance as (
    select a.participant_id, round(sum(a.distance_km), 2) as km
    from public.activity_submissions as a
    where a.review_status = 'approved'
      and a.activity_date between settings.event_start_date and settings.event_end_date
    group by a.participant_id
  )
  select p.id, p.participant_code, p.full_name, p.achievement_approved,
         d.km, c.certificate_number, c.revoked_at
  from public.participants as p
  join approved_distance as d on d.participant_id = p.id
  left join public.participant_certificates as c on c.participant_id = p.id
  where p.registration_status = 'approved'
    and d.km >= settings.min_distance_km
  order by p.full_name;
end;
$function$;

revoke all on function public.admin_diploma_candidates() from public, anon;
grant execute on function public.admin_diploma_candidates() to authenticated;
notify pgrst, 'reload schema';
