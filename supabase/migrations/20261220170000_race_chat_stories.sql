-- Short-lived community status posts (stories).
create table if not exists public.race_chat_stories (
  id uuid primary key default gen_random_uuid(),
  owner_key text not null,
  owner_label text not null,
  body text not null check (char_length(body) between 2 and 280),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  constraint race_chat_stories_expiry_check check (expires_at > created_at)
);

create index if not exists race_chat_stories_active_idx
  on public.race_chat_stories (expires_at desc, created_at desc);

create index if not exists race_chat_stories_owner_created_idx
  on public.race_chat_stories (owner_key, created_at desc);

alter table public.race_chat_stories enable row level security;
revoke all on table public.race_chat_stories from anon, authenticated;
grant select, insert, delete on table public.race_chat_stories to service_role;
