-- Require a chosen guest identity, persist one-time join notices, and broadcast chat changes.
create table if not exists public.race_chat_guest_typing (
  guest_session_id uuid primary key references public.race_chat_guest_sessions(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create index if not exists race_chat_guest_typing_updated_at_idx
  on public.race_chat_guest_typing(updated_at desc);
alter table public.race_chat_guest_typing enable row level security;
revoke all on table public.race_chat_guest_typing from anon, authenticated;
grant all on table public.race_chat_guest_typing to service_role;

alter table public.race_chat_guest_sessions
  drop constraint if exists race_chat_guest_sessions_nickname_check;
alter table public.race_chat_guest_sessions
  add constraint race_chat_guest_sessions_nickname_check
  check (char_length(btrim(nickname)) between 2 and 32);

create table if not exists public.race_chat_system_events (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique check (char_length(event_key) between 8 and 180),
  event_type text not null check (event_type in ('join')),
  sender_label text not null check (char_length(btrim(sender_label)) between 2 and 80),
  created_at timestamptz not null default now()
);
create index if not exists race_chat_system_events_created_idx
  on public.race_chat_system_events(created_at desc);
alter table public.race_chat_system_events enable row level security;
revoke all on table public.race_chat_system_events from anon, authenticated;
grant all on table public.race_chat_system_events to service_role;

create or replace function public.broadcast_race_chat_change()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, realtime
as $function$
declare
  v_row jsonb;
begin
  v_row := case when TG_OP = 'DELETE' then to_jsonb(OLD) else to_jsonb(NEW) end;
  perform realtime.send(
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'record_id', coalesce(v_row ->> 'id', v_row ->> 'participant_id', v_row ->> 'guest_session_id')
    ),
    'chat_changed',
    'race-chat:main',
    true
  );
  return null;
end;
$function$;
revoke all on function public.broadcast_race_chat_change() from public, anon, authenticated;

drop trigger if exists race_chat_messages_broadcast on public.race_chat_messages;
create trigger race_chat_messages_broadcast
  after insert or update or delete on public.race_chat_messages
  for each row execute function public.broadcast_race_chat_change();

drop trigger if exists race_chat_system_events_broadcast on public.race_chat_system_events;
create trigger race_chat_system_events_broadcast
  after insert or update or delete on public.race_chat_system_events
  for each row execute function public.broadcast_race_chat_change();

drop trigger if exists race_chat_typing_broadcast on public.race_chat_typing;
create trigger race_chat_typing_broadcast
  after insert or update or delete on public.race_chat_typing
  for each row execute function public.broadcast_race_chat_change();

drop trigger if exists race_chat_guest_typing_broadcast on public.race_chat_guest_typing;
create trigger race_chat_guest_typing_broadcast
  after insert or update or delete on public.race_chat_guest_typing
  for each row execute function public.broadcast_race_chat_change();

drop policy if exists race_chat_public_room_broadcast_read on realtime.messages;
create policy race_chat_public_room_broadcast_read
  on realtime.messages
  for select
  to anon, authenticated
  using (realtime.topic() = 'race-chat:main' and extension = 'broadcast');
