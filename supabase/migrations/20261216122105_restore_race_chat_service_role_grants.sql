-- Restore server-only access required by race-chat shared messages and typing.
-- Browser roles remain locked out; the Edge Function accesses these tables with service_role.
alter table public.race_chat_reactions enable row level security;
alter table public.race_chat_typing enable row level security;

revoke all on table public.race_chat_reactions from anon, authenticated;
revoke all on table public.race_chat_typing from anon, authenticated;

grant all on table public.race_chat_reactions to service_role;
grant all on table public.race_chat_typing to service_role;
