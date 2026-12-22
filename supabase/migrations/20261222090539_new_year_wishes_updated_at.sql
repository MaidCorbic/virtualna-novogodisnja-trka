alter table public.new_year_wishes
  add column if not exists updated_at timestamptz not null default now();

notify pgrst, 'reload schema';
