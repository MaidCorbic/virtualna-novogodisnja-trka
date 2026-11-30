-- Optional participant photo accompanying an activity submission.
-- The required activity proof remains unchanged.
alter table public.activity_submissions
  add column if not exists photo_object_path text;
