-- Community chat expansion: direct messages, search, presence, voice media, and push subscriptions.
-- All reads/writes go through the race-chat Edge Function using service_role.
create table if not exists public.race_chat_conversations (
  id uuid primary key default gen_random_uuid(),
  participant_low uuid not null references public.participants(id) on delete cascade,
  participant_high uuid not null references public.participants(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  constraint race_chat_conversation_pair_check check (participant_low < participant_high),
  constraint race_chat_conversation_pair_unique unique (participant_low, participant_high)
);
create index if not exists race_chat_conversations_low_activity_idx
  on public.race_chat_conversations(participant_low, last_message_at desc);
create index if not exists race_chat_conversations_high_activity_idx
  on public.race_chat_conversations(participant_high, last_message_at desc);

create table if not exists public.race_chat_direct_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.race_chat_conversations(id) on delete cascade,
  sender_participant_id uuid not null references public.participants(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 600),
  attachment_path text,
  attachment_type text check (attachment_type is null or attachment_type in ('voice')),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  constraint race_chat_direct_message_content_check check (
    (char_length(btrim(body)) > 0) or attachment_path is not null
  ),
  constraint race_chat_direct_message_attachment_check check (
    (attachment_path is null and attachment_type is null)
    or (attachment_path is not null and attachment_type = 'voice')
  )
);
create index if not exists race_chat_direct_messages_conversation_idx
  on public.race_chat_direct_messages(conversation_id, created_at desc);
create index if not exists race_chat_direct_messages_sender_idx
  on public.race_chat_direct_messages(sender_participant_id, created_at desc);

create table if not exists public.race_chat_direct_reads (
  message_id uuid not null references public.race_chat_direct_messages(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (message_id, participant_id)
);
create index if not exists race_chat_direct_reads_participant_idx
  on public.race_chat_direct_reads(participant_id, read_at desc);

create table if not exists public.race_chat_presence (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  last_seen_at timestamptz not null default now()
);
create index if not exists race_chat_presence_last_seen_idx
  on public.race_chat_presence(last_seen_at desc);

create table if not exists public.race_chat_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 20 and 2048),
  p256dh text not null,
  auth text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists race_chat_push_subscriptions_participant_idx
  on public.race_chat_push_subscriptions(participant_id) where enabled;

create index if not exists race_chat_messages_body_search_idx
  on public.race_chat_messages using gin (to_tsvector('simple', coalesce(body, '')));

alter table public.race_chat_conversations enable row level security;
alter table public.race_chat_direct_messages enable row level security;
alter table public.race_chat_direct_reads enable row level security;
alter table public.race_chat_presence enable row level security;
alter table public.race_chat_push_subscriptions enable row level security;

revoke all on table public.race_chat_conversations from anon, authenticated;
revoke all on table public.race_chat_direct_messages from anon, authenticated;
revoke all on table public.race_chat_direct_reads from anon, authenticated;
revoke all on table public.race_chat_presence from anon, authenticated;
revoke all on table public.race_chat_push_subscriptions from anon, authenticated;
grant all on table public.race_chat_conversations to service_role;
grant all on table public.race_chat_direct_messages to service_role;
grant all on table public.race_chat_direct_reads to service_role;
grant all on table public.race_chat_presence to service_role;
grant all on table public.race_chat_push_subscriptions to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('race-chat-voice', 'race-chat-voice', false, 5242880, array['audio/webm','audio/ogg','audio/mp4','audio/mpeg'])
on conflict (id) do update set public = false, file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

-- The bucket is private; only the Edge Function's service role can upload/read and issue signed URLs.
