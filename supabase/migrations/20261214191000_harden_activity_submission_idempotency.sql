-- Harden activity submission idempotency and single-active OTP challenges.
-- Safe to apply repeatedly; existing production rows are preserved.

create table if not exists public.activity_submission_requests (
  request_id uuid primary key,
  participant_id uuid not null references public.participants(id) on delete cascade,
  submission_id uuid references public.activity_submissions(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.activity_submission_requests enable row level security;
revoke all on table public.activity_submission_requests from anon, authenticated;

create index if not exists activity_submission_requests_created_at_idx
  on public.activity_submission_requests (created_at);

alter table public.activity_submissions
  add column if not exists proof_sha256 text,
  add column if not exists submission_request_id uuid;

create unique index if not exists activity_submissions_participant_proof_sha256_idx
  on public.activity_submissions (participant_id, proof_sha256)
  where proof_sha256 is not null;

create unique index if not exists activity_submissions_submission_request_id_uidx
  on public.activity_submissions (submission_request_id)
  where submission_request_id is not null;

create unique index if not exists participant_activity_email_challenges_one_active_per_participant_uidx
  on public.participant_activity_email_challenges (participant_id)
  where consumed_at is null;
