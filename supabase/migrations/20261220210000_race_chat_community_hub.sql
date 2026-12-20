create table if not exists public.race_chat_polls (
 id uuid primary key default gen_random_uuid(), owner_key text not null, owner_label text not null,
 question text not null check(char_length(question) between 5 and 180),
 options jsonb not null check(jsonb_typeof(options)='array' and jsonb_array_length(options) between 2 and 6),
 created_at timestamptz not null default now(), expires_at timestamptz
);
create table if not exists public.race_chat_poll_votes (
 id uuid primary key default gen_random_uuid(), poll_id uuid not null references public.race_chat_polls(id) on delete cascade,
 voter_key text not null, option_index integer not null check(option_index between 0 and 5),
 created_at timestamptz not null default now(), unique(poll_id,voter_key)
);
create table if not exists public.race_chat_events (
 id uuid primary key default gen_random_uuid(), owner_key text not null, owner_label text not null,
 title text not null check(char_length(title) between 3 and 120),
 description text not null default '' check(char_length(description)<=500),
 location text not null check(char_length(location) between 2 and 160),
 starts_at timestamptz not null, created_at timestamptz not null default now()
);
create table if not exists public.race_chat_event_rsvps (
 id uuid primary key default gen_random_uuid(), event_id uuid not null references public.race_chat_events(id) on delete cascade,
 attendee_key text not null, attendee_label text not null, created_at timestamptz not null default now(),
 unique(event_id,attendee_key)
);
alter table public.race_chat_polls enable row level security;
alter table public.race_chat_poll_votes enable row level security;
alter table public.race_chat_events enable row level security;
alter table public.race_chat_event_rsvps enable row level security;
revoke all on public.race_chat_polls,public.race_chat_poll_votes,public.race_chat_events,public.race_chat_event_rsvps from anon,authenticated;
grant all on public.race_chat_polls,public.race_chat_poll_votes,public.race_chat_events,public.race_chat_event_rsvps to service_role;