-- Web Push is intentionally not supported by the race chat.
-- The legacy migration created this table, but it has no subscriptions and is no longer used.
drop table if exists public.race_chat_push_subscriptions;
