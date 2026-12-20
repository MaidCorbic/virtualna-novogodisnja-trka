alter table public.race_chat_messages
  add column if not exists edited_at timestamptz;

comment on column public.race_chat_messages.edited_at is
  'Timestamp of the most recent edit to a group chat message.';
