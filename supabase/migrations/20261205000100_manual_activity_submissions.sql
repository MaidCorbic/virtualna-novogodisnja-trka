-- Allow participant-submitted manual activity records without an uploaded evidence file.
-- Manual records remain pending and require an explicit administrator decision.
alter table public.activity_submissions
  alter column proof_object_path drop not null;

alter table public.activity_submissions
  add column if not exists submission_method text not null default 'evidence';

alter table public.activity_submissions
  drop constraint if exists activity_submissions_submission_method_check;
alter table public.activity_submissions
  add constraint activity_submissions_submission_method_check
  check (submission_method in ('evidence', 'manual'));

comment on column public.activity_submissions.submission_method is
  'Način dostave aktivnosti: evidence (priložen dokaz) ili manual (ručni unos bez dokaza, obavezna ručna provjera).';

notify pgrst, 'reload schema';
