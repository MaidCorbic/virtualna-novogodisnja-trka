alter table public.admin_notifications
  drop constraint if exists admin_notifications_event_type_check;

alter table public.admin_notifications
  add constraint admin_notifications_event_type_check
  check (event_type = any (array[
    'registration',
    'activity',
    'problem_report',
    'activity_review',
    'registration_review',
    'individual_email_queued'
  ]::text[]));
