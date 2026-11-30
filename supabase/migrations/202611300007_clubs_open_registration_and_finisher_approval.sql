-- Optional club affiliation, immediate registration, explicit finisher approval,
-- public aggregate club statistics, and administrator contact-message deletion.

alter table public.participants
  add column if not exists club_name text,
  add column if not exists achievement_approved boolean not null default false,
  add column if not exists achievement_approved_at timestamptz,
  add column if not exists achievement_approved_by uuid;

alter table public.participants
  drop constraint if exists participants_club_name_length_check;
alter table public.participants
  add constraint participants_club_name_length_check
  check (club_name is null or char_length(trim(club_name)) <= 120);

drop policy if exists "Event admins can delete contact messages" on public.contact_messages;
create policy "Event admins can delete contact messages"
  on public.contact_messages for delete to authenticated
  using (public.is_event_admin());
grant delete on public.contact_messages to authenticated;
grant select, insert on public.contact_messages to service_role;

drop function if exists public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer);
create or replace function public.register_participant(
  p_full_name text, p_email text, p_city text, p_country text,
  p_is_minor boolean, p_guardian_name text, p_guardian_email text,
  p_guardian_consent boolean, p_privacy_consent boolean,
  p_rules_consent boolean, p_age integer, p_club_name text
)
returns table(participant_code text, access_token text)
language plpgsql security definer set search_path = ''
as $function$
declare
  v_code text;
  v_token text := encode(extensions.gen_random_bytes(32), 'hex');
  v_today date := (now() at time zone 'Europe/Sarajevo')::date;
begin
  if v_today > date '2027-01-15' then
    raise exception 'Rok za registraciju je završen.';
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
  if p_club_name is not null and char_length(trim(p_club_name)) > 120 then
    raise exception 'Naziv kluba može imati najviše 120 znakova.';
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
    participant_code, full_name, email, city, country, club_name, age, is_minor,
    guardian_name, guardian_email, guardian_consent,
    privacy_consent, rules_consent, access_token_hash
  ) values (
    v_code, trim(p_full_name), lower(trim(p_email)),
    nullif(trim(p_city), ''), nullif(trim(p_country), ''),
    nullif(trim(p_club_name), ''), p_age, false, null, null, false,
    p_privacy_consent, p_rules_consent,
    extensions.digest(convert_to(v_token, 'UTF8'), 'sha256')
  );
  return query select v_code, v_token;
exception when unique_violation then
  raise exception 'Prijava s ovom e-mail adresom već postoji.';
end;
$function$;

revoke all on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer,text)
  from public, anon, authenticated;
grant execute on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer,text)
  to service_role;

create or replace function public.get_participant_status(p_participant_code text, p_access_token text)
returns jsonb language plpgsql stable security definer
set search_path = 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_participant public.participants%rowtype;
  v_pending integer;
  v_approved integer;
  v_total numeric(10,2);
begin
  select * into v_participant from public.participants
  where participant_code = upper(trim(p_participant_code))
    and access_token_hash = extensions.digest(convert_to(coalesce(p_access_token, ''), 'UTF8'), 'sha256');
  if not found then raise exception 'Podaci za provjeru nisu ispravni.'; end if;

  select count(*) filter (where review_status = 'pending'),
         count(*) filter (where review_status = 'approved'),
         coalesce(sum(distance_km) filter (where review_status = 'approved'), 0)
    into v_pending, v_approved, v_total
  from public.activity_submissions where participant_id = v_participant.id;

  return jsonb_build_object(
    'participant_code', v_participant.participant_code,
    'registration_status', v_participant.registration_status,
    'club_name', v_participant.club_name,
    'pending_activities', v_pending,
    'approved_activities', v_approved,
    'approved_kilometres', v_total,
    'achievement_approved', (v_participant.achievement_approved and v_total >= 4)
  );
end;
$function$;

create or replace function public.get_public_event_stats()
returns jsonb language sql stable security definer
set search_path = 'public', 'pg_temp'
as $function$
select jsonb_build_object(
  'participants', (select count(*) from public.participants p where p.registration_status = 'approved'),
  'kilometres', (select coalesce(sum(a.distance_km), 0)
    from public.activity_submissions a join public.participants p on p.id = a.participant_id
    where p.registration_status = 'approved' and a.review_status = 'approved'),
  'clubs', (select count(distinct lower(trim(p.club_name))) from public.participants p
    where p.registration_status = 'approved' and nullif(trim(p.club_name), '') is not null),
  'club_members', (select count(*) from public.participants p
    where p.registration_status = 'approved' and nullif(trim(p.club_name), '') is not null)
);
$function$;

create or replace function public.get_public_club_stats()
returns jsonb language sql stable security definer
set search_path = 'public', 'pg_temp'
as $function$
select coalesce(jsonb_agg(jsonb_build_object('club', grouped.club, 'participants', grouped.participants)
  order by grouped.participants desc, grouped.club asc), '[]'::jsonb)
from (
  select min(trim(p.club_name)) as club, count(*)::integer as participants
  from public.participants p
  where p.registration_status = 'approved' and nullif(trim(p.club_name), '') is not null
  group by lower(trim(p.club_name))
) grouped;
$function$;

grant execute on function public.get_public_club_stats() to anon, authenticated;
grant execute on function public.get_public_event_stats() to anon, authenticated;
grant execute on function public.get_participant_status(text,text) to anon, authenticated;

create or replace function public.reset_achievement_if_below_target()
returns trigger language plpgsql set search_path = 'public', 'pg_temp'
as $function$
declare
  v_participant_id uuid := coalesce(new.participant_id, old.participant_id);
  v_total numeric(10,2);
begin
  select coalesce(sum(distance_km), 0) into v_total
  from public.activity_submissions
  where participant_id = v_participant_id and review_status = 'approved';
  if v_total < 4 then
    update public.participants set achievement_approved = false,
      achievement_approved_at = null, achievement_approved_by = null
    where id = v_participant_id and achievement_approved = true;
  end if;
  return coalesce(new, old);
end;
$function$;

drop trigger if exists reset_achievement_if_below_target_trigger on public.activity_submissions;
create trigger reset_achievement_if_below_target_trigger
after insert or update of review_status, distance_km or delete
on public.activity_submissions for each row
execute function public.reset_achievement_if_below_target();

notify pgrst, 'reload schema';
