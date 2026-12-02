create table if not exists public.event_daily_challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 3 and 100),
  description text not null check (char_length(btrim(description)) between 5 and 500),
  challenge_date date not null,
  category text not null default 'optional' check (category in ('movement','consistency','community','wellbeing','optional')),
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (challenge_date, title)
);
create index if not exists event_daily_challenges_public_date_idx on public.event_daily_challenges (challenge_date) where is_published = true;
alter table public.event_daily_challenges enable row level security;
revoke all on public.event_daily_challenges from anon, authenticated;
grant select on public.event_daily_challenges to anon, authenticated;
grant insert, update, delete on public.event_daily_challenges to authenticated;
create policy "Public can read published daily challenges" on public.event_daily_challenges for select to anon, authenticated using (is_published = true and challenge_date between current_date - 1 and current_date + 7);
create policy "Event admins manage daily challenges" on public.event_daily_challenges for all to authenticated using (public.has_event_admin_permission('activities.review')) with check (public.has_event_admin_permission('activities.review'));

create table if not exists public.event_volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  email text not null check (char_length(btrim(email)) between 5 and 254),
  city text not null check (char_length(btrim(city)) between 2 and 100),
  role_interest text not null check (role_interest in ('volunteer','ambassador','both')),
  experience text null check (experience is null or char_length(experience) <= 1000),
  availability text null check (availability is null or char_length(availability) <= 500),
  consent boolean not null default false check (consent = true),
  status text not null default 'pending' check (status in ('pending','contacted','accepted','declined')),
  admin_note text null check (admin_note is null or char_length(admin_note) <= 1000),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists event_volunteer_applications_created_idx on public.event_volunteer_applications (created_at desc);
create index if not exists event_volunteer_applications_status_idx on public.event_volunteer_applications (status, created_at desc);
alter table public.event_volunteer_applications enable row level security;
revoke all on public.event_volunteer_applications from anon, authenticated;
grant insert on public.event_volunteer_applications to anon;
grant select, update on public.event_volunteer_applications to authenticated;
create policy "Public can submit volunteer applications" on public.event_volunteer_applications for insert to anon with check (status = 'pending' and reviewed_by is null and reviewed_at is null and admin_note is null and consent = true);
create policy "Event admins read volunteer applications" on public.event_volunteer_applications for select to authenticated using (public.has_event_admin_permission('activities.review'));
create policy "Event admins update volunteer applications" on public.event_volunteer_applications for update to authenticated using (public.has_event_admin_permission('activities.review')) with check (public.has_event_admin_permission('activities.review'));

create or replace function public.set_event_community_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
revoke all on function public.set_event_community_updated_at() from public, anon, authenticated;
create trigger event_daily_challenges_updated_at before update on public.event_daily_challenges for each row execute function public.set_event_community_updated_at();
create trigger event_volunteer_applications_updated_at before update on public.event_volunteer_applications for each row execute function public.set_event_community_updated_at();
