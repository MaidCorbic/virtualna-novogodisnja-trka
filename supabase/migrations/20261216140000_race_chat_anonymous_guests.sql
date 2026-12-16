create table if not exists public.race_chat_guest_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  nickname text not null check (char_length(btrim(nickname)) between 5 and 32),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);

alter table public.race_chat_guest_sessions enable row level security;
revoke all on table public.race_chat_guest_sessions from anon, authenticated;
grant all on table public.race_chat_guest_sessions to service_role;

alter table public.race_chat_messages
  add column if not exists guest_session_id uuid references public.race_chat_guest_sessions(id) on delete set null;

alter table public.race_chat_messages drop constraint if exists race_chat_message_sender_check;
alter table public.race_chat_messages drop constraint if exists race_chat_messages_sender_role_check;

alter table public.race_chat_messages
  add constraint race_chat_messages_sender_role_check
  check (sender_role = any (array['runner'::text, 'organizer'::text, 'guest'::text]));

alter table public.race_chat_messages
  add constraint race_chat_message_sender_check
  check (
    (sender_role = 'runner' and participant_id is not null and admin_id is null and guest_session_id is null)
    or (sender_role = 'organizer' and participant_id is null and admin_id is not null and guest_session_id is null)
    or (sender_role = 'guest' and participant_id is null and admin_id is null and guest_session_id is not null)
  );

create index if not exists race_chat_messages_guest_session_created_idx
  on public.race_chat_messages (guest_session_id, created_at desc)
  where guest_session_id is not null;

create index if not exists race_chat_guest_sessions_expiry_idx
  on public.race_chat_guest_sessions (expires_at);
