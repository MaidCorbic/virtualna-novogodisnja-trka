create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 90),
  email text not null check (char_length(email) between 5 and 160),
  subject text not null check (char_length(subject) between 3 and 120),
  message text not null check (char_length(message) between 10 and 4000),
  privacy_consent boolean not null default false check (privacy_consent = true),
  source_ip_hash text,
  status text not null default 'new' check (status in ('new','read','replied','archived')),
  admin_note text,
  created_at timestamptz not null default now()
);
create index if not exists contact_messages_created_at_idx on public.contact_messages (created_at desc);
create index if not exists contact_messages_ip_created_idx on public.contact_messages (source_ip_hash, created_at desc);
alter table public.contact_messages enable row level security;
drop policy if exists "Event admins can read contact messages" on public.contact_messages;
create policy "Event admins can read contact messages" on public.contact_messages
for select to authenticated using (public.is_event_admin());
drop policy if exists "Event admins can update contact messages" on public.contact_messages;
create policy "Event admins can update contact messages" on public.contact_messages
for update to authenticated using (public.is_event_admin()) with check (public.is_event_admin());
revoke all on public.contact_messages from anon, authenticated;
grant select, update on public.contact_messages to authenticated;

-- The Edge Function uses the service role to enforce server-side rate limiting
-- and insert messages; explicit grants are required in addition to RLS bypass.
grant select, insert on public.contact_messages to service_role;
