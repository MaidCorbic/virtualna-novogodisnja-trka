-- Isolated PostgreSQL 17 integration test for PR #440 migrations.
-- This bootstraps only the existing objects those migrations depend on.
\set ON_ERROR_STOP on

create schema extensions;
create extension if not exists pgcrypto with schema extensions;
create role anon;
create role authenticated;
create role service_role;

create sequence public.participant_code_seq;
create table public.event_control_settings (
  id boolean primary key default true,
  maintenance_mode boolean not null default false,
  maintenance_message text not null default '',
  registration_start_date date not null default current_date - 1,
  registration_end_date date not null default current_date + 1
);
insert into public.event_control_settings (id) values (true);

create table public.registration_motivation_quotes (quote_text text not null);
insert into public.registration_motivation_quotes values ('Svaki korak je novi početak.');

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  participant_code text not null unique,
  full_name text not null,
  email text not null unique,
  city text,
  country text,
  club_name text,
  age integer,
  gender text,
  is_minor boolean not null default false,
  guardian_name text,
  guardian_email text,
  guardian_consent boolean not null default false,
  privacy_consent boolean not null default false,
  rules_consent boolean not null default false,
  registration_status text not null default 'approved',
  access_token_hash bytea not null,
  motivation_message text,
  public_name_consent boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.activity_submissions (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id),
  photo_object_path text,
  created_at timestamptz not null default now(),
  review_status text not null default 'pending'
);

create or replace function public.participant_has_access(p_id uuid, p_token text)
returns boolean language sql stable set search_path = ''
as $$ select exists (
  select 1 from public.participants p
  where p.id = p_id
    and p.access_token_hash = extensions.digest(convert_to(p_token, 'UTF8'), 'sha256')
); $$;

-- Existing RPC signatures that migration 002/003 replace.
create function public.register_participant(
  text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer,text,text,boolean
) returns table(participant_code text, access_token text, motivation_message text)
language sql as $$ select null::text, null::text, null::text; $$;

create function public.get_participant_profile(text,text)
returns jsonb language sql as $$ select '{}'::jsonb; $$;

\ir ../supabase/migrations/202612270001_private_photo_thumbnails.sql
\ir ../supabase/migrations/202612270002_public_photo_consent.sql
\ir ../supabase/migrations/202612270003_photo_consent_withdrawal.sql

do $$
declare
  v_columns integer;
  v_default text;
  v_exec_service boolean;
  v_exec_anon boolean;
  v_profile jsonb;
  v_id uuid;
begin
  select count(*) into v_columns
  from information_schema.columns
  where table_schema='public'
    and table_name='participants'
    and column_name in (
      'public_photo_consent','public_photo_consent_at',
      'public_photo_consent_version','public_photo_consent_withdrawn_at'
    );
  if v_columns <> 4 then raise exception 'Expected four photo consent columns, found %', v_columns; end if;

  select column_default into v_default
  from information_schema.columns
  where table_schema='public' and table_name='participants'
    and column_name='public_photo_consent';
  if v_default not like '%false%' then raise exception 'Existing participants must default to opted out'; end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='activity_submissions'
      and column_name='photo_thumbnail_object_path'
  ) then raise exception 'Thumbnail object path column missing'; end if;

  select has_function_privilege('service_role',
    'public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer,text,text,boolean,boolean)',
    'execute') into v_exec_service;
  select has_function_privilege('anon',
    'public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer,text,text,boolean,boolean)',
    'execute') into v_exec_anon;
  if not v_exec_service or v_exec_anon then
    raise exception 'Registration RPC grants are incorrect';
  end if;

  insert into public.participants (
    participant_code,full_name,email,age,access_token_hash,public_photo_consent,
    public_photo_consent_at,public_photo_consent_version
  ) values (
    'VNT27-000001','Test User','test@example.invalid',30,
    extensions.digest(convert_to('test-token-0123456789-0123456789','UTF8'),'sha256'),
    true,now(),'photo-gallery-consent-v1'
  ) returning id into v_id;

  v_profile := public.get_participant_profile(
    'VNT27-000001','test-token-0123456789-0123456789'
  );
  if (v_profile->>'public_photo_consent')::boolean is not true then
    raise exception 'Token-protected profile did not return consent state';
  end if;
  if v_profile->>'participant_code' <> 'VNT27-000001' then
    raise exception 'Profile participant code missing';
  end if;
  begin
    perform public.get_participant_profile('VNT27-000001','wrong-token');
    raise exception 'Invalid token unexpectedly returned a profile';
  exception when others then
    if sqlerrm = 'Invalid token unexpectedly returned a profile' then raise; end if;
    if sqlerrm <> 'Podaci za pristup nisu ispravni.' then raise; end if;
  end;
end;
$$;

select 'PASS: migrations 001–003 applied and PostgreSQL assertions succeeded' as result;
