alter table public.participants
  add column if not exists chat_profile_bio text,
  add column if not exists chat_profile_club text,
  add column if not exists chat_profile_public_consent boolean not null default false;
alter table public.participants
  drop constraint if exists participants_chat_profile_bio_length,
  add constraint participants_chat_profile_bio_length check (chat_profile_bio is null or char_length(btrim(chat_profile_bio)) <= 240),
  drop constraint if exists participants_chat_profile_club_length,
  add constraint participants_chat_profile_club_length check (chat_profile_club is null or char_length(btrim(chat_profile_club)) <= 80);