-- Add lightweight reactions to private runner conversations.
-- Writes are performed only by the race-chat Edge Function with service_role.
create table if not exists public.race_chat_direct_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.race_chat_direct_messages(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  reaction text not null check (reaction in ('👍', '❤️', '😂', '🔥', '👏')),
  created_at timestamptz not null default now(),
  constraint race_chat_direct_reaction_unique
    unique (message_id, participant_id, reaction)
);

create index if not exists race_chat_direct_reactions_message_idx
  on public.race_chat_direct_reactions(message_id);

alter table public.race_chat_direct_reactions enable row level security;

-- The browser must never access this table directly. The Edge Function validates
-- the chat session, conversation membership, and target message before each write.
revoke all on table public.race_chat_direct_reactions from anon, authenticated;
grant all on table public.race_chat_direct_reactions to service_role;
