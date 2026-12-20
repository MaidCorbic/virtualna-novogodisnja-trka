create table if not exists public.race_chat_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_participant_id uuid not null references public.participants(id) on delete cascade,
  sender_participant_id uuid not null references public.participants(id) on delete cascade,
  conversation_id uuid not null references public.race_chat_conversations(id) on delete cascade,
  message_id uuid not null unique references public.race_chat_direct_messages(id) on delete cascade,
  message_preview text not null default '',
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint race_chat_notifications_no_self check (recipient_participant_id <> sender_participant_id),
  constraint race_chat_notifications_preview_length check (char_length(message_preview) <= 160)
);
create index if not exists race_chat_notifications_recipient_created_idx
  on public.race_chat_notifications (recipient_participant_id, created_at desc);
create index if not exists race_chat_notifications_unread_idx
  on public.race_chat_notifications (recipient_participant_id, created_at desc)
  where read_at is null;
alter table public.race_chat_notifications enable row level security;
revoke all on table public.race_chat_notifications from anon, authenticated;
grant select, insert, update on table public.race_chat_notifications to service_role;