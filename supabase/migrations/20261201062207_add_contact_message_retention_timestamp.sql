alter table public.contact_messages
  add column if not exists updated_at timestamptz not null default now();

create or replace function public.set_contact_message_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_contact_message_updated_at on public.contact_messages;
create trigger set_contact_message_updated_at
before update on public.contact_messages
for each row execute function public.set_contact_message_updated_at();

comment on column public.contact_messages.updated_at is 'Last administrative update, used as the contact-message retention reference date.';