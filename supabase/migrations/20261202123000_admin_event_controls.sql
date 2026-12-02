-- Central event controls for the admin operations centre.
create table if not exists public.event_control_settings (
  id boolean primary key default true check (id),
  event_name text not null default 'Prva Virtualna novogodišnja trka u Tuzli',
  event_start_date date not null default date '2026-12-15',
  event_end_date date not null default date '2027-01-15',
  registration_start_date date not null default date '2026-12-01',
  registration_end_date date not null default date '2027-01-15',
  min_distance_km numeric(8,2) not null default 4.00 check (min_distance_km > 0 and min_distance_km <= 1000),
  maintenance_mode boolean not null default false,
  maintenance_message text not null default 'Prijave i slanje aktivnosti su privremeno pauzirani zbog održavanja.',
  updated_by uuid,
  updated_at timestamptz not null default now(),
  constraint event_control_dates_valid check (event_start_date <= event_end_date and registration_start_date <= registration_end_date)
);
insert into public.event_control_settings(id) values(true) on conflict(id) do nothing;
alter table public.event_control_settings enable row level security;
revoke all on public.event_control_settings from anon, authenticated;
grant select, insert, update, delete on public.event_control_settings to service_role;

create or replace function public.admin_get_event_control_settings()
returns jsonb language plpgsql stable security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.is_event_super_admin() then
    raise exception 'Samo glavni administrator može pregledati postavke događaja.' using errcode='42501';
  end if;
  return (select to_jsonb(s) - 'id' - 'updated_by' from public.event_control_settings s where id=true);
end;
$$;

create or replace function public.admin_update_event_control_settings(
  p_event_name text,
  p_event_start_date date,
  p_event_end_date date,
  p_registration_start_date date,
  p_registration_end_date date,
  p_min_distance_km numeric,
  p_maintenance_mode boolean,
  p_maintenance_message text
) returns jsonb language plpgsql security definer
set search_path = public, pg_temp
as $$
declare v_result jsonb;
begin
  if auth.uid() is null or not public.is_event_super_admin() then
    raise exception 'Samo glavni administrator može mijenjati postavke događaja.' using errcode='42501';
  end if;
  if p_event_name is null or char_length(trim(p_event_name)) not between 3 and 120
     or p_event_start_date is null or p_event_end_date is null or p_event_start_date > p_event_end_date
     or p_registration_start_date is null or p_registration_end_date is null or p_registration_start_date > p_registration_end_date
     or p_min_distance_km is null or p_min_distance_km <= 0 or p_min_distance_km > 1000
     or p_maintenance_message is null or char_length(trim(p_maintenance_message)) not between 5 and 300 then
    raise exception 'Provjeri naziv, datume, minimalnu distancu i poruku održavanja.';
  end if;
  update public.event_control_settings set
    event_name=trim(p_event_name), event_start_date=p_event_start_date, event_end_date=p_event_end_date,
    registration_start_date=p_registration_start_date, registration_end_date=p_registration_end_date,
    min_distance_km=p_min_distance_km, maintenance_mode=coalesce(p_maintenance_mode,false),
    maintenance_message=trim(p_maintenance_message), updated_by=auth.uid(), updated_at=now()
  where id=true;
  select to_jsonb(s) - 'id' - 'updated_by' into v_result from public.event_control_settings s where id=true;
  return v_result;
end;
$$;

revoke all on function public.admin_get_event_control_settings() from public, anon;
revoke all on function public.admin_update_event_control_settings(text,date,date,date,date,numeric,boolean,text) from public, anon;
grant execute on function public.admin_get_event_control_settings() to authenticated;
grant execute on function public.admin_update_event_control_settings(text,date,date,date,date,numeric,boolean,text) to authenticated;

-- Registration is governed by the saved event settings, not hard-coded dates.
create or replace function public.register_participant(
 p_full_name text,p_email text,p_city text,p_country text,p_is_minor boolean,
 p_guardian_name text,p_guardian_email text,p_guardian_consent boolean,
 p_privacy_consent boolean,p_rules_consent boolean,p_age integer,
 p_club_name text,p_gender text,p_public_name_consent boolean
)
returns table(participant_code text,access_token text,motivation_message text)
language plpgsql security definer set search_path=''
as $function$
declare
 v_code text;
 v_token text := encode(extensions.gen_random_bytes(16),'hex');
 v_quote text;
 v_today date := (now() at time zone 'Europe/Sarajevo')::date;
 v_settings record;
begin
 select s.* into v_settings from public.event_control_settings s where s.id=true;
 if not found then raise exception 'Postavke događaja nisu dostupne. Pokušaj kasnije.'; end if;
 if v_settings.maintenance_mode then raise exception '%',v_settings.maintenance_message; end if;
 if v_today < v_settings.registration_start_date then raise exception 'Registracija još nije otvorena.'; end if;
 if v_today > v_settings.registration_end_date then raise exception 'Rok za registraciju je završen.'; end if;
 if p_full_name is null or char_length(trim(p_full_name)) not between 2 and 120 then raise exception 'Unesi ispravno ime i prezime.'; end if;
 if p_email is null or char_length(trim(p_email)) not between 5 and 254 or position('@' in p_email)<2 then raise exception 'Unesi ispravnu e-mail adresu.'; end if;
 if p_age is null or p_age<18 or p_age>120 then raise exception 'Učešće je dozvoljeno osobama od 18 do 120 godina.'; end if;
 if p_club_name is not null and char_length(trim(p_club_name))>120 then raise exception 'Naziv kluba može imati najviše 120 znakova.'; end if;
 if p_gender is not null and p_gender not in ('female','male','other','prefer_not_to_say') then raise exception 'Odabrani podatak o spolu nije ispravan.'; end if;
 if coalesce(p_privacy_consent,false) is not true or coalesce(p_rules_consent,false) is not true then raise exception 'Potrebna je potvrda politike privatnosti i pravila događaja.'; end if;
 if coalesce(p_is_minor,false) then raise exception 'Prijave osoba mlađih od 18 godina trenutno nisu omogućene.'; end if;
 v_code := 'VNT27-' || lpad(nextval('public.participant_code_seq')::text,6,'0');
 select q.quote_text into v_quote from public.registration_motivation_quotes q
 where not exists(select 1 from public.participants p where p.motivation_message=q.quote_text)
 order by random() limit 1 for update skip locked;
 if v_quote is null then
  select q.quote_text into v_quote from public.registration_motivation_quotes q order by random() limit 1;
  v_quote := coalesce(v_quote,'Svaki korak je novi početak.') || ' — Tvoja startna oznaka: ' || v_code || '.';
 end if;
 insert into public.participants(
  participant_code,full_name,email,city,country,club_name,age,gender,is_minor,
  guardian_name,guardian_email,guardian_consent,privacy_consent,rules_consent,
  access_token_hash,motivation_message,public_name_consent
 ) values(
  v_code,trim(p_full_name),lower(trim(p_email)),nullif(trim(p_city),''),nullif(trim(p_country),''),nullif(trim(p_club_name),''),p_age,p_gender,false,
  null,null,false,p_privacy_consent,p_rules_consent,
  extensions.digest(convert_to(v_token,'UTF8'),'sha256'),v_quote,coalesce(p_public_name_consent,false)
 );
 return query select v_code,v_token,v_quote;
exception when unique_violation then
 raise exception 'Prijava s ovom e-mail adresom već postoji.';
end;
$function$;

-- Pause participant activity submissions during maintenance and enforce the configured event dates.
create or replace function public.enforce_event_submission_window()
returns trigger language plpgsql security definer
set search_path = public, pg_temp
as $$
declare s public.event_control_settings%rowtype;
begin
 select * into s from public.event_control_settings where id=true;
 if not found then raise exception 'Postavke događaja nisu dostupne.'; end if;
 if s.maintenance_mode then raise exception '%',s.maintenance_message; end if;
 if new.activity_date < s.event_start_date or new.activity_date > s.event_end_date then
   raise exception 'Datum aktivnosti mora biti između % i %.',s.event_start_date,s.event_end_date;
 end if;
 return new;
end;
$$;
drop trigger if exists enforce_event_submission_window on public.activity_submissions;
create trigger enforce_event_submission_window
before insert or update of activity_date on public.activity_submissions
for each row execute function public.enforce_event_submission_window();
