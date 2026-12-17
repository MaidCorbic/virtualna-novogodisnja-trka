-- Additive Race Messenger delivery receipts, conversation preferences, and moderation audit.
-- All access remains server-mediated by the race-chat Edge Function.
alter table public.race_chat_direct_messages
  add column if not exists delivered_at timestamptz;
alter table public.race_chat_messages
  add column if not exists edited_at timestamptz;

alter table public.race_chat_direct_reactions
  drop constraint if exists race_chat_direct_reactions_reaction_check;
alter table public.race_chat_direct_reactions
  add constraint race_chat_direct_reactions_reaction_check
  check (reaction in ('👍', '❤️', '😂', '🔥', '👏', '😍', '🎉', '💪', '😮', '🙏', '💯', '😢'));

create table if not exists public.race_chat_conversation_preferences (
  participant_id uuid not null references public.participants(id) on delete cascade,
  conversation_id uuid not null references public.race_chat_conversations(id) on delete cascade,
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  is_muted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (participant_id, conversation_id)
);
create index if not exists race_chat_conversation_preferences_conversation_idx
  on public.race_chat_conversation_preferences(conversation_id);

create table if not exists public.race_chat_moderation_audit (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  action text not null check (action in ('pin','unpin','hide','unhide','mute','unmute','report_resolved','report_dismissed')),
  message_id uuid references public.race_chat_messages(id) on delete set null,
  target_participant_id uuid references public.participants(id) on delete set null,
  report_id uuid references public.race_chat_reports(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists race_chat_moderation_audit_created_idx
  on public.race_chat_moderation_audit(created_at desc);

alter table public.race_chat_conversation_preferences enable row level security;
alter table public.race_chat_moderation_audit enable row level security;
revoke all on table public.race_chat_conversation_preferences from anon, authenticated;
revoke all on table public.race_chat_moderation_audit from anon, authenticated;
grant all on table public.race_chat_conversation_preferences to service_role;
grant all on table public.race_chat_moderation_audit to service_role;
