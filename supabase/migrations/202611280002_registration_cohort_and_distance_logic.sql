-- Align registration dates with Europe/Sarajevo and validate activity submissions
-- against the participant's registration cohort. Existing public forms remain disabled
-- in the frontend until the organiser explicitly enables them.

create or replace function public.register_participant(
  p_full_name text,
  p_email text,
  p_city text,
  p_country text,
  p_is_minor boolean,
  p_guardian_name text,
  p_guardian_email text,
  p_guardian_consent boolean,
  p_privacy_consent boolean,
  p_rules_consent boolean
)
returns table (participant_code text, access_token text)
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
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
  if coalesce(p_privacy_consent, false) is not true
     or coalesce(p_rules_consent, false) is not true then
    raise exception 'Potrebna je potvrda politike privatnosti i pravila događaja.';
  end if;
  if coalesce(p_is_minor, false) and (
    coalesce(p_guardian_consent, false) is not true
    or nullif(trim(p_guardian_name), '') is null
    or nullif(trim(p_guardian_email), '') is null
  ) then
    raise exception 'Za maloljetnog učesnika potrebni su podaci i saglasnost roditelja/staratelja.';
  end if;

  v_code := 'VNT27-' || lpad(nextval('public.participant_code_seq')::text, 6, '0');

  insert into public.participants (
    participant_code, full_name, email, city, country, is_minor,
    guardian_name, guardian_email, guardian_consent,
    privacy_consent, rules_consent, access_token_hash
  ) values (
    v_code, trim(p_full_name), lower(trim(p_email)),
    nullif(trim(p_city), ''), nullif(trim(p_country), ''),
    coalesce(p_is_minor, false), nullif(trim(p_guardian_name), ''),
    nullif(lower(trim(p_guardian_email)), ''), coalesce(p_guardian_consent, false),
    p_privacy_consent, p_rules_consent,
    extensions.digest(convert_to(v_token, 'UTF8'), 'sha256')
  );

  return query select v_code, v_token;
exception
  when unique_violation then
    raise exception 'Prijava s ovom e-mail adresom već postoji.';
end;
$$;

revoke all on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean) from public;
grant execute on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean) to anon, authenticated;

-- A separate function avoids changing the return type of the existing verifier.
-- It is callable only by the Edge Function's service role.
create or replace function public.verify_participant_for_activity_v2(
  p_participant_code text,
  p_access_token text
)
returns table (
  participant_id uuid,
  registration_status text,
  registration_date date
)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  select
    p.id,
    p.registration_status,
    (p.created_at at time zone 'Europe/Sarajevo')::date
  from public.participants p
  where p.participant_code = upper(trim(coalesce(p_participant_code, '')))
    and p.access_token_hash = extensions.digest(
      convert_to(coalesce(p_access_token, ''), 'UTF8'),
      'sha256'
    )
  limit 1;
$$;

revoke all on function public.verify_participant_for_activity_v2(text, text) from public, anon, authenticated;
grant execute on function public.verify_participant_for_activity_v2(text, text) to service_role;
