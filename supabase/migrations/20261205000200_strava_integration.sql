-- Secure Strava OAuth storage and idempotent activity provenance.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.strava_oauth_states (
  state_hash text primary key,
  participant_id uuid not null references public.participants(id) on delete cascade,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table private.strava_oauth_states enable row level security;
revoke all on private.strava_oauth_states from public, anon, authenticated;
grant select, insert, update, delete on private.strava_oauth_states to service_role;

create table if not exists private.strava_connections (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  athlete_id bigint not null unique,
  refresh_token_ciphertext text not null,
  refresh_token_iv text not null,
  scopes text[] not null default '{}',
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table private.strava_connections enable row level security;
revoke all on private.strava_connections from public, anon, authenticated;
grant select, insert, update, delete on private.strava_connections to service_role;

alter table public.activity_submissions
  add column if not exists source_provider text,
  add column if not exists source_activity_id text,
  add column if not exists source_athlete_id bigint;

alter table public.activity_submissions
  drop constraint if exists activity_submissions_submission_method_check;
alter table public.activity_submissions
  add constraint activity_submissions_submission_method_check
  check (submission_method = any (array['evidence','manual','strava']));

alter table public.activity_submissions
  add constraint activity_submissions_source_provider_check
  check (source_provider is null or source_provider = 'strava');

create unique index if not exists activity_submissions_strava_activity_unique
  on public.activity_submissions (source_provider, source_activity_id)
  where source_provider = 'strava' and source_activity_id is not null;

comment on table private.strava_connections is
  'Private Strava OAuth connections. Refresh tokens are AES-GCM encrypted by the Edge Function and never exposed through the Data API.';
comment on table private.strava_oauth_states is
  'Short-lived, single-use OAuth state records for binding Strava authorization to an approved race participant.';
notify pgrst, 'reload schema';