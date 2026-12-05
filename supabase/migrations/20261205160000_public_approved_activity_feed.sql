-- Privacy-safe public activity feed: approved activities from approved participants only.
create or replace function public.get_public_activity_feed()
returns table(display_name text, activity_type text, distance_km numeric, activity_date date, approved_at timestamptz)
language sql stable security definer set search_path = ''
as $function$
  select case when p.public_name_consent is true
      then coalesce(nullif(btrim(p.full_name), ''), 'Učesnik') else 'Učesnik' end,
    a.activity_type, a.distance_km, a.activity_date,
    coalesce(a.reviewed_at, a.updated_at, a.created_at)
  from public.activity_submissions a
  join public.participants p on p.id = a.participant_id
  cross join public.event_control_settings s
  where s.id = true
    and p.registration_status = 'approved'
    and a.review_status = 'approved'
    and a.activity_date between s.event_start_date and s.event_end_date
  order by coalesce(a.reviewed_at, a.updated_at, a.created_at) desc, a.id desc
  limit 12;
$function$;
revoke all on function public.get_public_activity_feed() from public;
grant execute on function public.get_public_activity_feed() to anon, authenticated;
