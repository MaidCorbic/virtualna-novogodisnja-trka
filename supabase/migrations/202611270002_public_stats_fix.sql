-- Correct public event statistics:
-- Count every approved participant, including participants who have not submitted an activity yet.
-- Sum only approved activities belonging to approved participants.
create or replace function public.get_public_event_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'participants',
      (
        select count(*)
        from public.participants p
        where p.registration_status = 'approved'
      ),
    'kilometres',
      (
        select coalesce(sum(a.distance_km), 0)
        from public.activity_submissions a
        join public.participants p on p.id = a.participant_id
        where p.registration_status = 'approved'
          and a.review_status = 'approved'
      )
  );
$$;

revoke all on function public.get_public_event_stats() from public;
grant execute on function public.get_public_event_stats() to anon, authenticated;
