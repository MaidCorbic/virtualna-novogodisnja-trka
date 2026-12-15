-- Per-recipient read receipts for shared-room messages.
create table if not exists public.race_chat_message_reads (
  message_id uuid not null references public.race_chat_messages(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (message_id, participant_id)
);
create index if not exists race_chat_message_reads_participant_idx
  on public.race_chat_message_reads(participant_id, read_at desc);
create index if not exists race_chat_message_reads_message_idx
  on public.race_chat_message_reads(message_id);
alter table public.race_chat_message_reads enable row level security;
revoke all on table public.race_chat_message_reads from anon, authenticated;
grant all on table public.race_chat_message_reads to service_role;
