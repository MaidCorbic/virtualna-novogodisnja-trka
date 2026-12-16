-- Persist original shared-chat attachment names and guest profile photos.
-- The Edge Function remains the only writer; existing service_role/RLS boundaries are unchanged.
alter table public.race_chat_messages
  add column if not exists attachment_name text;

alter table public.race_chat_guest_sessions
  add column if not exists avatar_url text;
