alter table public.participants
  add column if not exists gender text;

alter table public.participants
  drop constraint if exists participants_gender_check;

alter table public.participants
  add constraint participants_gender_check
  check (gender is null or gender in ('female','male','other','prefer_not_to_say'));

alter table public.contact_messages
  add column if not exists category text not null default 'general';

alter table public.contact_messages
  drop constraint if exists contact_messages_category_check;

alter table public.contact_messages
  add constraint contact_messages_category_check
  check (category in ('general','problem'));

alter table public.contact_messages
  drop constraint if exists contact_messages_status_check;

alter table public.contact_messages
  add constraint contact_messages_status_check
  check (status in ('new','read','replied','archived','in_progress','resolved','rejected'));

drop function if exists public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer,text);

create function public.register_participant(
 p_full_name text, p_email text, p_city text, p_country text,
 p_is_minor boolean, p_guardian_name text, p_guardian_email text,
 p_guardian_consent boolean, p_privacy_consent boolean,
 p_rules_consent boolean, p_age integer, p_club_name text,
 p_gender text
)
returns table(participant_code text, access_token text, motivation_message text)
language plpgsql security definer set search_path = ''
as $function$
declare
 v_code text;
 v_token text := encode(extensions.gen_random_bytes(16), 'hex');
 v_quote text;
 v_today date := (now() at time zone 'Europe/Sarajevo')::date;
begin
 if v_today > date '2027-01-15' then raise exception 'Rok za registraciju je završen.'; end if;
 if p_full_name is null or char_length(trim(p_full_name)) not between 2 and 120 then raise exception 'Unesi ispravno ime i prezime.'; end if;
 if p_email is null or char_length(trim(p_email)) not between 5 and 254 or position('@' in p_email) < 2 then raise exception 'Unesi ispravnu e-mail adresu.'; end if;
 if p_age is null or p_age < 18 or p_age > 120 then raise exception 'Učešće je dozvoljeno osobama od 18 do 120 godina.'; end if;
 if p_club_name is not null and char_length(trim(p_club_name)) > 120 then raise exception 'Naziv kluba može imati najviše 120 znakova.'; end if;
 if p_gender is not null and p_gender not in ('female','male','other','prefer_not_to_say') then raise exception 'Odabrani podatak o spolu nije ispravan.'; end if;
 if coalesce(p_privacy_consent, false) is not true or coalesce(p_rules_consent, false) is not true then raise exception 'Potrebna je potvrda politike privatnosti i pravila događaja.'; end if;
 if coalesce(p_is_minor, false) then raise exception 'Prijave osoba mlađih od 18 godina trenutno nisu omogućene.'; end if;
 v_code := 'VNT27-' || lpad(nextval('public.participant_code_seq')::text, 6, '0');
 select q.quote_text into v_quote
 from public.registration_motivation_quotes q
 where not exists (select 1 from public.participants p where p.motivation_message = q.quote_text)
 order by random() limit 1 for update skip locked;
 if v_quote is null then
   select q.quote_text into v_quote from public.registration_motivation_quotes q order by random() limit 1;
   v_quote := coalesce(v_quote, 'Svaki korak je novi početak.') || ' — Tvoja startna oznaka: ' || v_code || '.';
 end if;
 insert into public.participants (
  participant_code, full_name, email, city, country, club_name, age, gender, is_minor,
  guardian_name, guardian_email, guardian_consent, privacy_consent, rules_consent,
  access_token_hash, motivation_message
 ) values (
  v_code, trim(p_full_name), lower(trim(p_email)),
  nullif(trim(p_city), ''), nullif(trim(p_country), ''), nullif(trim(p_club_name), ''),
  p_age, p_gender, false, null, null, false, p_privacy_consent, p_rules_consent,
  extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), v_quote
 );
 return query select v_code, v_token, v_quote;
exception when unique_violation then
 raise exception 'Prijava s ovom e-mail adresom već postoji.';
end;
$function$;

revoke all on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer,text,text) from public, anon, authenticated;
grant execute on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer,text,text) to service_role;
