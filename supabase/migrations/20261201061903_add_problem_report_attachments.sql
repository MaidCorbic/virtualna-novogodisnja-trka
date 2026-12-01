alter table public.contact_messages
  add column if not exists problem_type text,
  add column if not exists attachment_object_path text;

alter table public.contact_messages
  drop constraint if exists contact_messages_problem_type_length_check;

alter table public.contact_messages
  add constraint contact_messages_problem_type_length_check
  check (problem_type is null or char_length(problem_type) between 2 and 80);

alter table public.contact_messages
  drop constraint if exists contact_messages_attachment_path_check;

alter table public.contact_messages
  add constraint contact_messages_attachment_path_check
  check (attachment_object_path is null or attachment_object_path like 'problem-reports/%');

comment on column public.contact_messages.problem_type is 'Problem category selected by the sender.';
comment on column public.contact_messages.attachment_object_path is 'Private Storage object path for an optional screenshot or photo attached to a problem report.';
