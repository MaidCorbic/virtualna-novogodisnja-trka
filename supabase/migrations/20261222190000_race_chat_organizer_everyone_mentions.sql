-- Allow organizer-originated group mentions without inventing a participant identity.
alter table public.race_chat_group_mentions
  alter column sender_participant_id drop not null;

alter table public.race_chat_group_mentions
  add column if not exists sender_label text not null default 'Trkač';

alter table public.race_chat_group_mentions
  drop constraint if exists race_chat_group_mentions_no_self;

alter table public.race_chat_group_mentions
  add constraint race_chat_group_mentions_no_self
  check (sender_participant_id is null or recipient_participant_id <> sender_participant_id);

-- Older rows continue to resolve the sender through the participant profile.
