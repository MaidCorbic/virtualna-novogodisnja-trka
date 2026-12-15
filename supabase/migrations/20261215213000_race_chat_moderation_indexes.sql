-- Cover chat foreign keys used in moderation, reporting, and audit views.
create index if not exists race_chat_messages_admin_id_idx
  on public.race_chat_messages(admin_id) where admin_id is not null;
create index if not exists race_chat_messages_pinned_by_idx
  on public.race_chat_messages(pinned_by) where pinned_by is not null;
create index if not exists race_chat_messages_hidden_by_idx
  on public.race_chat_messages(hidden_by) where hidden_by is not null;
create index if not exists race_chat_reports_reporter_idx
  on public.race_chat_reports(reporter_participant_id);
create index if not exists race_chat_reports_resolved_by_idx
  on public.race_chat_reports(resolved_by) where resolved_by is not null;
create index if not exists race_chat_mutes_created_by_idx
  on public.race_chat_mutes(created_by);
