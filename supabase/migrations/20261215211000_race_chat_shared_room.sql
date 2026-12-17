-- Private, moderated shared chat for approved race participants and authorized organizers.
-- All table operations are performed by the race-chat Edge Function using service_role.
create table if not exists public.race_chat_sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  participant_id uuid not null references public.participants(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index if not exists race_chat_sessions_participant_idx
  on public.race_chat_sessions(participant_id, expires_at desc);

create table if not exists public.race_chat_auth_attempts (
  ip_hash text primary key check (ip_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default now(),
  attempts integer not null default 1 check (attempts between 1 and 1000)
);
create or replace function public.consume_race_chat_auth_attempt(p_ip_hash text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp
as $function$
declare v_attempts integer; v_window timestamptz := now();
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid rate-limit key.'; end if;
  insert into public.race_chat_auth_attempts(ip_hash, window_started_at, attempts)
  values (p_ip_hash, v_window, 1)
  on conflict (ip_hash) do update
    set attempts = case when public.race_chat_auth_attempts.window_started_at < v_window - interval '1 hour'
      then 1 else least(public.race_chat_auth_attempts.attempts + 1, 1000) end,
      window_started_at = case when public.race_chat_auth_attempts.window_started_at < v_window - interval '1 hour'
      then v_window else public.race_chat_auth_attempts.window_started_at end
  returning attempts into v_attempts;
  return v_attempts <= 20;
end;
$function$;

create table if not exists public.race_chat_messages (
  id uuid primary key default gen_random_uuid(),
  room_key text not null default 'main' check (room_key = 'main'),
  sender_role text not null check (sender_role in ('runner', 'organizer')),
  participant_id uuid references public.participants(id) on delete set null,
  admin_id uuid references auth.users(id) on delete set null,
  sender_label text not null check (char_length(btrim(sender_label)) between 2 and 80),
  body text not null check (char_length(btrim(body)) between 1 and 600),
  pinned_at timestamptz,
  pinned_by uuid references auth.users(id) on delete set null,
  hidden_at timestamptz,
  hidden_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint race_chat_message_sender_check check (
    (sender_role = 'runner' and participant_id is not null and admin_id is null)
    or (sender_role = 'organizer' and participant_id is null and admin_id is not null)
  )
);
create index if not exists race_chat_messages_room_created_idx on public.race_chat_messages(room_key, created_at desc);
create index if not exists race_chat_messages_participant_created_idx on public.race_chat_messages(participant_id, created_at desc);
create index if not exists race_chat_messages_pinned_idx on public.race_chat_messages(pinned_at desc) where pinned_at is not null;

create table if not exists public.race_chat_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.race_chat_messages(id) on delete cascade,
  reporter_participant_id uuid not null references public.participants(id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 3 and 300),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null,
  unique(message_id, reporter_participant_id)
);
create index if not exists race_chat_reports_status_created_idx on public.race_chat_reports(status, created_at desc);

create table if not exists public.race_chat_mutes (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  muted_until timestamptz not null,
  reason text not null default 'Privremeno ograničenje zbog moderacije.' check (char_length(reason) between 3 and 300),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

-- Shared-room reactions and participant typing used by the Edge Function.
-- Guest reactions are added later by race_chat_guest_features.sql.
create table if not exists public.race_chat_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.race_chat_messages(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  reaction text not null check (reaction in ('👍','❤️','😂','🔥','👏','😍','🎉','💪','😮','🙏','💯','😢')),
  created_at timestamptz not null default now(),
  constraint race_chat_reactions_message_id_participant_id_reaction_key
    unique (message_id, participant_id, reaction)
);

create table if not exists public.race_chat_typing (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  updated_at timestamptz not null default now()
);

alter table public.race_chat_sessions enable row level security;
alter table public.race_chat_auth_attempts enable row level security;
alter table public.race_chat_messages enable row level security;
alter table public.race_chat_reports enable row level security;
alter table public.race_chat_mutes enable row level security;
alter table public.race_chat_reactions enable row level security;
alter table public.race_chat_typing enable row level security;

revoke all on table public.race_chat_sessions from anon, authenticated;
revoke all on table public.race_chat_auth_attempts from anon, authenticated;
revoke all on table public.race_chat_messages from anon, authenticated;
revoke all on table public.race_chat_reports from anon, authenticated;
revoke all on table public.race_chat_mutes from anon, authenticated;
revoke all on table public.race_chat_reactions from anon, authenticated;
revoke all on table public.race_chat_typing from anon, authenticated;
grant all on table public.race_chat_sessions to service_role;
grant all on table public.race_chat_auth_attempts to service_role;
grant all on table public.race_chat_messages to service_role;
grant all on table public.race_chat_reports to service_role;
grant all on table public.race_chat_mutes to service_role;
grant all on table public.race_chat_reactions to service_role;
grant all on table public.race_chat_typing to service_role;
revoke all on function public.consume_race_chat_auth_attempt(text) from public, anon, authenticated;
grant execute on function public.consume_race_chat_auth_attempt(text) to service_role;
