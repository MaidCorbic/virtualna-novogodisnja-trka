-- Public organiser notices: public read is time-windowed; management is super-admin only.
create table if not exists public.event_public_notices (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 3 and 100),
  message text not null check (char_length(btrim(message)) between 3 and 700),
  notice_type text not null default 'info' check (notice_type in ('info','success','warning','urgent')),
  is_active boolean not null default true,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_public_notices_valid_window check (ends_at is null or ends_at > starts_at)
);

create index if not exists event_public_notices_public_window_idx
  on public.event_public_notices (is_active, starts_at desc, ends_at);

alter table public.event_public_notices enable row level security;

drop policy if exists "Public can read active event notices" on public.event_public_notices;
create policy "Public can read active event notices"
  on public.event_public_notices for select to anon
  using (is_active = true and starts_at <= now() and (ends_at is null or ends_at > now()));

drop policy if exists "Authenticated super admins can read all event notices" on public.event_public_notices;
create policy "Authenticated super admins can read all event notices"
  on public.event_public_notices for select to authenticated
  using (public.is_event_super_admin());

drop policy if exists "Super admins manage event notices" on public.event_public_notices;
create policy "Super admins manage event notices"
  on public.event_public_notices for all to authenticated
  using (public.is_event_super_admin())
  with check (public.is_event_super_admin());

revoke all on public.event_public_notices from public;
grant select on public.event_public_notices to anon, authenticated;
grant insert, update, delete on public.event_public_notices to authenticated;
