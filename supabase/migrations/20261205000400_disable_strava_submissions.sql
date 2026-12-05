-- Strava submissions are disabled; accept only participant evidence and manual submissions.
alter table public.activity_submissions
  drop constraint if exists activity_submissions_submission_method_check;
alter table public.activity_submissions
  add constraint activity_submissions_submission_method_check
  check (submission_method in ('evidence', 'manual'));
comment on column public.activity_submissions.submission_method is
  'Način dostave aktivnosti: evidence (priložen dokaz) ili manual (ručni unos bez dokaza, obavezna ručna provjera).';
