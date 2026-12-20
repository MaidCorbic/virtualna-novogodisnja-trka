create table if not exists public.race_chat_group_mentions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.race_chat_messages(id) on delete cascade,
  recipient_participant_id uuid not null references public.participants(id) on delete cascade,
  sender_participant_id uuid not null references public.participants(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint race_chat_group_mentions_no_self check (recipient_participant_id <> sender_participant_id),
  constraint race_chat_group_mentions_unique unique (message_id, recipient_participant_id)
);
create index if not exists race_chat_group_mentions_recipient_created_idx
  on public.race_chat_group_mentions (recipient_participant_id, created_at desc);
create index if not exists race_chat_group_mentions_unread_idx
  on public.race_chat_group_mentions (recipient_participant_id, created_at desc)
  where read_at is null;
alter table public.race_chat_group_mentions enable row level security;
revoke all on table public.race_chat_group_mentions from anon, authenticated;
grant select, insert, update, delete on table public.race_chat_group_mentions to service_role;
