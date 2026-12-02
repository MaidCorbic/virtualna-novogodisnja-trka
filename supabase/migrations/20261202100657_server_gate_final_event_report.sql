-- Do not expose the final event report before the extended activity period closes.
create or replace function public.get_public_event_report()
returns jsonb language plpgsql stable security definer set search_path = ''
as $function$
begin
  if (now() at time zone 'Europe/Sarajevo')::date < date '2027-01-16' then
    return jsonb_build_object('available', false, 'available_from', '2027-01-16');
  end if;
  return (
    with people as (select p.id,p.country from public.participants p where p.registration_status='approved'),
    acts as (
      select a.id,a.participant_id,a.activity_type,a.activity_date,a.distance_km
      from public.activity_submissions a join people p on p.id=a.participant_id
      where a.review_status='approved' and a.activity_date between date '2026-12-15' and date '2027-01-15'
    ),
    totals as (
      select (select count(*) from people) participants,
       (select count(distinct country) from people where nullif(btrim(country),'') is not null) countries,
       (select count(*) from acts) activities,
       (select count(distinct participant_id) from acts) active_participants,
       (select coalesce(sum(distance_km),0)::numeric(12,2) from acts) approved_km,
       (select count(*) from public.participant_certificates c join people p on p.id=c.participant_id
        where c.revoked_at is null and c.approved_km>=4) finishers
    ),
    types as (
      select coalesce(jsonb_agg(jsonb_build_object('activity_type',activity_type,'activities',activities,'kilometres',kilometres) order by kilometres desc),'[]'::jsonb) items
      from (select activity_type,count(*) activities,sum(distance_km)::numeric(12,2) kilometres from acts group by activity_type)x
    ),
    days as (
      select coalesce(jsonb_agg(jsonb_build_object('date',activity_date,'activities',activities,'kilometres',kilometres) order by activity_date),'[]'::jsonb) items
      from (select activity_date,count(*) activities,sum(distance_km)::numeric(12,2) kilometres from acts group by activity_date)x
    )
    select jsonb_build_object('available',true,'event','Prva Virtualna novogodišnja trka u Tuzli',
      'period_start','2026-12-15','period_end','2027-01-15','participants',t.participants,
      'countries',t.countries,'activities',t.activities,'active_participants',t.active_participants,
      'approved_km',t.approved_km,'finishers',t.finishers,'by_activity',ty.items,'by_day',dy.items,'generated_at',now())
    from totals t cross join types ty cross join days dy
  );
end;
$function$;
