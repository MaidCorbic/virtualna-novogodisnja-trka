-- Community distance goal and verified participant badge catalogue.
-- All public totals use approved registrations and approved activity submissions only.

create table if not exists public.event_community_goal (
  id smallint primary key default 1 check (id = 1),
  target_km numeric(10,2) not null default 5000 check (target_km between 1 and 10000000),
  headline text not null default 'Zajedno do 5.000 kilometara' check (char_length(btrim(headline)) between 3 and 100),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

insert into public.event_community_goal (id, target_km, headline)
values (1, 5000, 'Zajedno do 5.000 kilometara')
on conflict (id) do nothing;

alter table public.event_community_goal enable row level security;
revoke all on public.event_community_goal from public, anon, authenticated;
grant select on public.event_community_goal to anon, authenticated;
grant update (target_km, headline, updated_at, updated_by) on public.event_community_goal to authenticated;

drop policy if exists "Anyone can read community goal" on public.event_community_goal;
create policy "Anyone can read community goal"
on public.event_community_goal for select to anon, authenticated
using (id = 1);

drop policy if exists "Event admins can update community goal" on public.event_community_goal;
create policy "Event admins can update community goal"
on public.event_community_goal for update to authenticated
using (id = 1 and public.has_event_admin_permission('activities.review'))
with check (id = 1 and public.has_event_admin_permission('activities.review'));

create or replace function public.get_public_community_goal()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select jsonb_build_object(
    'target_km', g.target_km,
    'headline', g.headline,
    'approved_km', coalesce(t.approved_km, 0),
    'remaining_km', greatest(0, g.target_km - coalesce(t.approved_km, 0)),
    'progress_percent', least(100, round((coalesce(t.approved_km, 0) / g.target_km) * 100, 2)),
    'completed', coalesce(t.approved_km, 0) >= g.target_km
  )
  from public.event_community_goal g
  cross join lateral (
    select coalesce(sum(a.distance_km), 0)::numeric(12,2) as approved_km
    from public.activity_submissions a
    join public.participants p on p.id = a.participant_id
    where p.registration_status = 'approved'
      and a.review_status = 'approved'
  ) t
  where g.id = 1;
$function$;

revoke all on function public.get_public_community_goal() from public;
grant execute on function public.get_public_community_goal() to anon, authenticated;

create or replace function public.get_participant_badges(
  p_participant_code text,
  p_access_token text
)
returns table (
  badge_key text,
  title text,
  description text,
  icon text,
  earned boolean,
  progress numeric,
  target numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_participant_id uuid;
  v_achievement_approved boolean;
  v_km numeric(12,2);
  v_activity_count integer;
  v_type_count integer;
  v_streak integer;
  v_new_year boolean;
begin
  if length(coalesce(p_access_token, '')) not between 32 and 200 then
    raise exception 'Podaci za pristup nisu ispravni.';
  end if;

  select p.id, coalesce(p.achievement_approved, false)
    into v_participant_id, v_achievement_approved
  from public.participants p
  where p.participant_code = upper(trim(p_participant_code))
    and p.access_token_hash = extensions.digest(convert_to(p_access_token, 'UTF8'), 'sha256')
    and p.registration_status = 'approved';

  if v_participant_id is null then
    raise exception 'Podaci za pristup nisu ispravni ili prijava nije odobrena.';
  end if;

  select coalesce(sum(a.distance_km), 0)::numeric(12,2),
         count(*)::integer,
         count(distinct a.activity_type)::integer,
         coalesce(bool_or(a.activity_date = date '2027-01-01'), false)
    into v_km, v_activity_count, v_type_count, v_new_year
  from public.activity_submissions a
  where a.participant_id = v_participant_id
    and a.review_status = 'approved';

  with distinct_days as (
    select distinct a.activity_date
    from public.activity_submissions a
    where a.participant_id = v_participant_id
      and a.review_status = 'approved'
  ), grouped_days as (
    select activity_date,
      activity_date - (row_number() over (order by activity_date))::integer as grp
    from distinct_days
  ), streaks as (
    select count(*)::integer as days from grouped_days group by grp
  )
  select coalesce(max(days), 0) into v_streak from streaks;

  return query
  select b.key, b.name, b.detail, b.symbol,
         b.current_value >= b.required_value,
         least(b.current_value, b.required_value),
         b.required_value
  from (values
    ('first_step','Prvi korak','Prva odobrena aktivnost','1×',v_activity_count::numeric,1::numeric),
    ('four_km','Prva meta','Ostvarena osnovna distanca od 4 km','4 KM',v_km,4::numeric),
    ('ten_km','Desetka','Ukupno 10 odobrenih kilometara','10 KM',v_km,10::numeric),
    ('quarter_hundred','Četvrtina stotke','Ukupno 25 odobrenih kilometara','25 KM',v_km,25::numeric),
    ('fifty_km','Zlatnih 50','Ukupno 50 odobrenih kilometara','50 KM',v_km,50::numeric),
    ('hundred_km','Stotka','Ukupno 100 odobrenih kilometara','100 KM',v_km,100::numeric),
    ('ultra_250','Ultra 250','Ukupno 250 odobrenih kilometara','250 KM',v_km,250::numeric),
    ('five_activities','Ustrajnost','Pet odobrenih aktivnosti','5×',v_activity_count::numeric,5::numeric),
    ('ten_activities','Sportski ritam','Deset odobrenih aktivnosti','10×',v_activity_count::numeric,10::numeric),
    ('three_sports','Svestrani sportista','Tri različite vrste sporta','3 SPORTA',v_type_count::numeric,3::numeric),
    ('five_sports','Sportski istraživač','Pet različitih vrsta sporta','5 SPORTOVA',v_type_count::numeric,5::numeric),
    ('three_day_streak','Tri dana u pokretu','Aktivnost tokom tri uzastopna dana','3 DANA',v_streak::numeric,3::numeric),
    ('week_streak','Sedmica kontinuiteta','Aktivnost tokom sedam uzastopnih dana','7 DANA',v_streak::numeric,7::numeric),
    ('new_year','Novogodišnji korak','Odobrena aktivnost 1. januara 2027.','01·01',case when v_new_year then 1::numeric else 0::numeric end,1::numeric),
    ('official_finisher','Službeni finisher','Organizator potvrdio završetak izazova','FIN',case when v_achievement_approved and v_km >= 4 then 1::numeric else 0::numeric end,1::numeric)
  ) as b(key,name,detail,symbol,current_value,required_value)
  order by case when b.current_value >= b.required_value then 0 else 1 end, b.required_value, b.key;
end;
$function$;

revoke all on function public.get_participant_badges(text,text) from public;
grant execute on function public.get_participant_badges(text,text) to anon, authenticated;
