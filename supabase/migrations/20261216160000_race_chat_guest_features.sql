-- Extend the shared-room reaction model to anonymous guest sessions without changing participant reactions.
-- Guest identity remains isolated from participant identity and is validated by the Edge Function.
alter table public.race_chat_reactions
  add column if not exists guest_session_id uuid
  references public.race_chat_guest_sessions(id) on delete cascade;

alter table public.race_chat_reactions
  alter column participant_id drop not null;

alter table public.race_chat_reactions
  drop constraint if exists race_chat_reactions_message_id_participant_id_reaction_key;

alter table public.race_chat_reactions
  drop constraint if exists race_chat_reactions_actor_check;

alter table public.race_chat_reactions
  add constraint race_chat_reactions_actor_check
  check (
    (participant_id is not null and guest_session_id is null)
    or (participant_id is null and guest_session_id is not null)
  );

create unique index if not exists race_chat_reactions_participant_unique
  on public.race_chat_reactions (message_id, participant_id, reaction)
  where participant_id is not null;

create unique index if not exists race_chat_reactions_guest_unique
  on public.race_chat_reactions (message_id, guest_session_id, reaction)
  where guest_session_id is not null;

create index if not exists race_chat_reactions_guest_session_idx
  on public.race_chat_reactions (guest_session_id, message_id)
  where guest_session_id is not null;

alter table public.race_chat_reactions enable row level security;
revoke all on table public.race_chat_reactions from anon, authenticated;
grant all on table public.race_chat_reactions to service_role;
