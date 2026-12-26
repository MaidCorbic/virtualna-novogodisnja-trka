\set ON_ERROR_STOP on

create role anon;
create role authenticated;

create table public.event_control_settings (
  id boolean primary key,
  event_start_date date not null,
  event_end_date date not null
);

create table public.participants (
  id uuid primary key,
  created_at timestamptz not null,
  participant_code text not null unique,
  bib_number integer not null unique,
  public_name_consent boolean not null default false,
  full_name text not null,
  age smallint,
  club_name text,
  registration_status text not null,
  achievement_approved boolean not null default false
);

create table public.activity_submissions (
  id uuid primary key,
  participant_id uuid not null references public.participants(id),
  distance_km numeric(10,2) not null,
  review_status text not null,
  activity_type text,
  duration_seconds integer,
  activity_date date not null
);

create function public.participant_has_access(p_participant_id uuid, p_access_token text)
returns boolean
language sql
stable
as $function$
  select p_participant_id = '00000000-0000-0000-0000-000000000001'::uuid
    and p_access_token = repeat('x', 40);
$function$;

\i supabase/migrations/20261223100000_leaderboard_periods_and_rare_badges.sql
\i supabase/migrations/20261226130000_public_leaderboard_participant_age.sql
\i supabase/migrations/20261226160000_public_leaderboard_fast_query.sql

insert into public.event_control_settings (id, event_start_date, event_end_date)
values (true, date '2026-11-01', date '2027-01-15');

insert into public.participants (
  id, created_at, participant_code, bib_number, public_name_consent,
  full_name, age, club_name, registration_status, achievement_approved
) values
  ('00000000-0000-0000-0000-000000000001', timestamptz '2026-12-01 10:00:00+00',
   'VNT27-000001', 1, true, 'Runner A', 34, 'Tuzla Run Club', 'approved', false),
  ('00000000-0000-0000-0000-000000000002', timestamptz '2026-12-02 10:00:00+00',
   'VNT27-000002', 2, false, 'Private Runner', 42, 'Private Club', 'approved', false);

insert into public.activity_submissions (
  id, participant_id, distance_km, review_status, activity_type, duration_seconds, activity_date
)
select
  ('10000000-0000-0000-0000-' || lpad(greatest(1, day_no)::text, 12, '0'))::uuid,
  '00000000-0000-0000-0000-000000000001'::uuid,
  1, 'approved', 'running', 360, current_date - 13 + (day_no - 1)
from generate_series(1, 14) as series(day_no);

insert into public.activity_submissions values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 1, 'approved', 'running', 360, date '2026-11-20'),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 1, 'approved', 'walking', 720, date '2026-11-20'),
  ('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', 4, 'approved', 'running', 1440, date '2026-12-16'),
  ('20000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000002', 1, 'approved', 'running', 360, current_date - 2),
  ('20000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000002', 1, 'approved', 'walking', 720, current_date - 1),
  ('20000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000002', 50, 'pending', 'running', 18000, date '2026-12-22'),
  ('20000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000002', 100, 'approved', 'running', 36000, date '2026-10-31');

do $test$
declare
  v_km numeric;
  v_age integer;
  v_name text;
  v_club text;
  v_earned boolean;
  v_rarity text;
  v_rejected boolean := false;
begin
  select total_km into v_km
  from public.get_public_rankings('km', 50, 0, 'all')
  where bib_number = 1;
  if v_km <> 15 then raise exception 'All-event total expected 15 km, got %', v_km; end if;

  select total_km into v_km
  from public.get_public_rankings('km', 50, 0, '30d')
  where bib_number = 1;
  if v_km <> 14 then raise exception '30-day total expected 14 km, got %', v_km; end if;

  select total_km into v_km
  from public.get_public_rankings('km', 50, 0, '7d')
  where bib_number = 1;
  if v_km <> 7 then raise exception '7-day total expected 7 km, got %', v_km; end if;

  select total_km into v_km
  from public.get_public_rankings('km', 50, 0, 'all')
  where bib_number = 2;
  if v_km <> 7 then raise exception 'Approved all-event total expected 7 km, got %', v_km; end if;

  select age into v_age
  from public.get_public_rankings('km', 50, 0, 'all')
  where bib_number = 1;
  if v_age <> 34 then raise exception 'Publicly consented age expected 34, got %', v_age; end if;

  select age into v_age
  from public.get_public_rankings('km', 50, 0, 'all')
  where bib_number = 2;
  if v_age is not null then raise exception 'Age must remain hidden when public-name consent is false, got %', v_age; end if;

  select total_km into v_km
  from public.get_public_rankings('km', 50, 0, '7d')
  where bib_number = 2;
  if v_km <> 2 then raise exception 'Approved 7-day total expected 2 km, got %', v_km; end if;

  select display_name, club_name into v_name, v_club
  from public.get_public_rankings('km', 50, 0, 'all')
  where bib_number = 2;
  if v_name <> 'Učesnik 0002' or v_club is not null then
    raise exception 'Public identity/club consent was not preserved: %, %', v_name, v_club;
  end if;

  select earned, rarity into v_earned, v_rarity
  from public.get_participant_badges('VNT27-000001', repeat('x', 40))
  where badge_key = 'fourteen_day_streak';
  if v_earned is distinct from true or v_rarity <> 'legendary' then
    raise exception '14-day streak badge expected earned/legendary, got %/%', v_earned, v_rarity;
  end if;

  begin
    perform *
    from public.get_participant_badges('VNT27-000001', 'invalid-token');
  exception when others then
    v_rejected := true;
  end;
  if not v_rejected then raise exception 'Invalid participant token was not rejected'; end if;
end;
$test$;

select 'PASS: leaderboard periods, approved-activity aggregation, public consent, token-gated badges and 14-day award' as result;
