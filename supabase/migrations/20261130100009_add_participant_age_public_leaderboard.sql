-- Collect the participant's age (not date of birth) and expose it in the public ranking.
alter table public.participants
  add column if not exists age smallint;

alter table public.participants
  drop constraint if exists participants_age_check;

alter table public.participants
  add constraint participants_age_check check (age is null or age between 18 and 120);

drop function if exists public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean);

create function public.register_participant(
  p_full_name text,
  p_email text,
  p_city text,
  p_country text,
  p_is_minor boolean,
  p_guardian_name text,
  p_guardian_email text,
  p_guardian_consent boolean,
  p_privacy_consent boolean,
  p_rules_consent boolean,
  p_age integer
)
returns table(participant_code text, access_token text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_code text;
  v_token text := encode(extensions.gen_random_bytes(32), 'hex');
  v_today date := (now() at time zone 'Europe/Sarajevo')::date;
begin
  if v_today < date '2026-12-01' or v_today > date '2027-01-15' then
    raise exception 'Registracija trenutno nije otvorena.';
  end if;
  if p_full_name is null or char_length(trim(p_full_name)) not between 2 and 120 then
    raise exception 'Unesi ispravno ime i prezime.';
  end if;
  if p_email is null or char_length(trim(p_email)) not between 5 and 254
     or position('@' in p_email) < 2 then
    raise exception 'Unesi ispravnu e-mail adresu.';
  end if;
  if p_age is null or p_age < 18 or p_age > 120 then
    raise exception 'Učešće je dozvoljeno osobama od 18 do 120 godina.';
  end if;
  if coalesce(p_privacy_consent, false) is not true
     or coalesce(p_rules_consent, false) is not true then
    raise exception 'Potrebna je potvrda politike privatnosti i pravila događaja.';
  end if;
  if coalesce(p_is_minor, false) then
    raise exception 'Prijave osoba mlađih od 18 godina trenutno nisu omogućene.';
  end if;

  v_code := 'VNT27-' || lpad(nextval('public.participant_code_seq')::text, 6, '0');

  insert into public.participants (
    participant_code, full_name, email, city, country, age, is_minor,
    guardian_name, guardian_email, guardian_consent,
    privacy_consent, rules_consent, access_token_hash
  ) values (
    v_code, trim(p_full_name), lower(trim(p_email)),
    nullif(trim(p_city), ''), nullif(trim(p_country), ''), p_age,
    false, null, null, false,
    p_privacy_consent, p_rules_consent,
    extensions.digest(convert_to(v_token, 'UTF8'), 'sha256')
  );

  return query select v_code, v_token;
exception
  when unique_violation then
    raise exception 'Prijava s ovom e-mail adresom već postoji.';
end;
$function$;

revoke all on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer) from public;
revoke all on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer) from anon, authenticated;
grant execute on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer) to service_role;

drop function if exists public.get_public_leaderboard();
create function public.get_public_leaderboard()
returns table (
  participant_code text,
  country text,
  age smallint,
  total_km numeric
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    p.participant_code,
    coalesce(nullif(trim(p.country), ''), '—') as country,
    p.age,
    sum(a.distance_km)::numeric(10,2) as total_km
  from public.participants as p
  join public.activity_submissions as a on a.participant_id = p.id
  where p.registration_status = 'approved'
    and a.review_status = 'approved'
  group by p.id, p.participant_code, p.country, p.age
  having sum(a.distance_km) > 0
  order by sum(a.distance_km) desc, p.participant_code asc;
$function$;

revoke all on function public.get_public_leaderboard() from public;
grant execute on function public.get_public_leaderboard() to anon, authenticated;
