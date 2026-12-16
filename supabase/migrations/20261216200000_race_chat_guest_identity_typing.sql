-- Persist guest typing indicators separately from registered participant typing.
create table if not exists public.race_chat_guest_typing (
  guest_session_id uuid primary key references public.race_chat_guest_sessions(id) on delete cascade,
  updated_at timestamptz not null default now()
);

create index if not exists race_chat_guest_typing_updated_at_idx
  on public.race_chat_guest_typing(updated_at desc);

alter table public.race_chat_guest_typing enable row level security;
revoke all on table public.race_chat_guest_typing from anon, authenticated;
grant all on table public.race_chat_guest_typing to service_role;
