-- Prva virtualna novogodišnja trka u Tuzli
-- Initial secure data model. Run in Supabase SQL Editor.
-- Public users interact only through narrowly scoped RPC functions.
-- Personal records and evidence files are never exposed through public SELECT policies.

create extension if not exists pgcrypto with schema extensions;

create sequence if not exists public.participant_code_seq start 1;

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  participant_code text not null unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null,
  city text,
  country text,
  is_minor boolean not null default false,
  guardian_name text,
  guardian_email text,
  guardian_consent boolean not null default false,
  privacy_consent boolean not null default false,
  rules_consent boolean not null default false,
  registration_status text not null default 'pending'
    check (registration_status in ('pending', 'approved', 'rejected')),
  access_token_hash bytea not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint participants_email_not_blank check (char_length(trim(email)) >= 5),
  constraint participants_minor_guardian_check check (
    (is_minor = false) or
    (guardian_consent = true and guardian_name is not null and guardian_email is not null)
  ),
  constraint participants_required_consents check (privacy_consent = true and rules_consent = true)
);

create unique index if not exists participants_email_unique
  on public.participants (lower(email));

create table if not exists public.activity_submissions (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  activity_type text not null
    check (activity_type in ('running', 'walking', 'hiking', 'cycling', 'swimming', 'other')),
  distance_km numeric(8,2) not null check (distance_km > 0 and distance_km <= 1000),
  activity_date date not null,
  proof_object_path text not null,
  participant_note text,
  review_status text not null default 'pending'
    check (review_status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists activity_submissions_participant_idx
  on public.activity_submissions (participant_id, created_at desc);
create index if not exists activity_submissions_status_idx
  on public.activity_submissions (review_status, created_at);

create table if not exists public.event_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists participants_set_updated_at on public.participants;
create trigger participants_set_updated_at
before update on public.participants
for each row execute function public.set_updated_at();

drop trigger if exists activities_set_updated_at on public.activity_submissions;
create trigger activities_set_updated_at
before update on public.activity_submissions
for each row execute function public.set_updated_at();

create or replace function public.is_event_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.event_admins
    where user_id = (select auth.uid())
  );
$$;

-- Registration RPC: returns a one-time participant code and bearer token.
-- Only a hash of the bearer token is stored in the database.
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
begin
  if current_date < date '2026-12-01' or current_date > date '2027-01-15' then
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

-- Status lookup returns only the participant's own status and aggregate figures.
create or replace function public.get_participant_status(
  p_participant_code text,
  p_access_token text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_participant public.participants%rowtype;
  v_pending integer;
  v_approved integer;
  v_total numeric(10,2);
begin
  select * into v_participant
  from public.participants
  where participant_code = upper(trim(p_participant_code))
    and access_token_hash = extensions.digest(convert_to(coalesce(p_access_token, ''), 'UTF8'), 'sha256');

  if not found then
    raise exception 'Podaci za provjeru nisu ispravni.';
  end if;

  select
    count(*) filter (where review_status = 'pending'),
    count(*) filter (where review_status = 'approved'),
    coalesce(sum(distance_km) filter (where review_status = 'approved'), 0)
  into v_pending, v_approved, v_total
  from public.activity_submissions
  where participant_id = v_participant.id;

  return jsonb_build_object(
    'participant_code', v_participant.participant_code,
    'registration_status', v_participant.registration_status,
    'pending_activities', v_pending,
    'approved_activities', v_approved,
    'approved_kilometres', v_total
  );
end;
$$;

-- Public aggregate only: no names, email addresses, locations or participant IDs.
create or replace function public.get_public_event_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'participants', count(distinct p.id),
    'kilometres', coalesce(sum(a.distance_km), 0)
  )
  from public.participants p
  join public.activity_submissions a on a.participant_id = p.id
  where p.registration_status = 'approved'
    and a.review_status = 'approved';
$$;

alter table public.participants enable row level security;
alter table public.activity_submissions enable row level security;
alter table public.event_admins enable row level security;

drop policy if exists "Admins can read participants" on public.participants;
create policy "Admins can read participants"
on public.participants for select to authenticated
using (public.is_event_admin());

drop policy if exists "Admins can update participants" on public.participants;
create policy "Admins can update participants"
on public.participants for update to authenticated
using (public.is_event_admin())
with check (public.is_event_admin());

drop policy if exists "Admins can read activity submissions" on public.activity_submissions;
create policy "Admins can read activity submissions"
on public.activity_submissions for select to authenticated
using (public.is_event_admin());

drop policy if exists "Admins can update activity submissions" on public.activity_submissions;
create policy "Admins can update activity submissions"
on public.activity_submissions for update to authenticated
using (public.is_event_admin())
with check (public.is_event_admin());

drop policy if exists "Admins can read event admins" on public.event_admins;
create policy "Admins can read event admins"
on public.event_admins for select to authenticated
using (public.is_event_admin());

-- Private evidence bucket. Uploads will be handled by a server-side Edge Function.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'activity-proofs',
  'activity-proofs',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Event admins can read activity evidence" on storage.objects;
create policy "Event admins can read activity evidence"
on storage.objects for select to authenticated
using (bucket_id = 'activity-proofs' and public.is_event_admin());

revoke all on public.participants from anon, authenticated;
revoke all on public.activity_submissions from anon, authenticated;
revoke all on public.event_admins from anon, authenticated;
grant select, update on public.participants to authenticated;
grant select, update on public.activity_submissions to authenticated;
grant select on public.event_admins to authenticated;

revoke all on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean) from public;
grant execute on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean) to anon, authenticated;

revoke all on function public.get_participant_status(text,text) from public;
grant execute on function public.get_participant_status(text,text) to anon, authenticated;

revoke all on function public.get_public_event_stats() from public;
grant execute on function public.get_public_event_stats() to anon, authenticated;

revoke all on function public.is_event_admin() from public;
grant execute on function public.is_event_admin() to authenticated;
