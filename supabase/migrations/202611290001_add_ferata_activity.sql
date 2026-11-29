-- Add via ferrata as a first-class activity type.
-- Existing records remain unchanged.
alter table public.activity_submissions
  drop constraint if exists activity_submissions_activity_type_check;

alter table public.activity_submissions
  add constraint activity_submissions_activity_type_check
  check (activity_type in ('running', 'walking', 'hiking', 'cycling', 'swimming', 'ferata', 'other'));
