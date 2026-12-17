-- Store the elapsed time submitted with an activity.
-- Nullable for historical activities and non-timed activity types.
-- submit-activity validates new values as whole seconds, max 240 hours.
alter table public.activity_submissions
  add column if not exists duration_seconds integer;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'activity_submissions_duration_seconds_check'
      and conrelid = 'public.activity_submissions'::regclass
  ) then
    alter table public.activity_submissions
      add constraint activity_submissions_duration_seconds_check
      check (
        duration_seconds is null
        or duration_seconds between 1 and 864000
      );
  end if;
end
$$;

comment on column public.activity_submissions.duration_seconds is
  'Optional elapsed activity duration in whole seconds; historical activities may remain NULL.';
