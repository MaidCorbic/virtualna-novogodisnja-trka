-- Automatically issue the existing personalized diploma when approved event distance reaches the configured threshold.
-- System-issued certificates have no human issuer; manually issued certificates retain the administrator user id.
alter table public.participant_certificates
  alter column issued_by drop not null;

comment on column public.participant_certificates.issued_by is
  'Administrator user id for manual issuance; NULL when the certificate is issued automatically by the event system.';

create or replace function public.reset_achievement_if_below_target()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_participant_id uuid;
  v_total numeric(10,2);
  settings public.event_control_settings%rowtype;
  certificate public.participant_certificates%rowtype;
begin
  if tg_op = 'DELETE' then
    v_participant_id := old.participant_id;
  else
    v_participant_id := new.participant_id;
  end if;

  select ecs.*
    into settings
    from public.event_control_settings as ecs
   where ecs.id = true;

  if not found then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  select coalesce(round(sum(a.distance_km), 2), 0)
    into v_total
    from public.activity_submissions as a
   where a.participant_id = v_participant_id
     and a.review_status = 'approved'
     and a.activity_date between settings.event_start_date and settings.event_end_date;

  if v_total >= greatest(4, settings.min_distance_km) then
    if exists (
      select 1 from public.participants as p
       where p.id = v_participant_id
         and p.registration_status = 'approved'
    ) then
      insert into public.participant_certificates(participant_id, issued_by, approved_km)
      values (v_participant_id, null, v_total)
      on conflict (participant_id) do nothing;

      select pc.*
        into certificate
        from public.participant_certificates as pc
       where pc.participant_id = v_participant_id
       for update;

      -- A revoked certificate is an explicit administrative decision; never silently reinstate it.
      if found and certificate.revoked_at is null then
        update public.participant_certificates
           set approved_km = v_total,
               certificate_number = coalesce(certificate_number, 'VNT27-' || lpad(id::text, 6, '0'))
         where id = certificate.id;

        update public.participants
           set achievement_approved = true,
               achievement_approved_at = certificate.issued_at,
               achievement_approved_by = certificate.issued_by
         where id = v_participant_id;
      else
        update public.participants
           set achievement_approved = false,
               achievement_approved_at = null,
               achievement_approved_by = null
         where id = v_participant_id;
      end if;
    end if;
  else
    update public.participants
       set achievement_approved = false,
           achievement_approved_at = null,
           achievement_approved_by = null
     where id = v_participant_id
       and achievement_approved = true;
  end if;

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$function$;

-- Include activity-date edits in the same eligibility recalculation.
drop trigger if exists reset_achievement_if_below_target_trigger on public.activity_submissions;
create trigger reset_achievement_if_below_target_trigger
after insert or update of review_status, distance_km, activity_date, participant_id or delete
on public.activity_submissions
for each row execute function public.reset_achievement_if_below_target();

-- Backfill participants who already meet the threshold, so the wall is complete immediately.
do $backfill$
declare
  item record;
  certificate_id bigint;
begin
  for item in
    select p.id as participant_id, round(sum(a.distance_km), 2) as approved_km
      from public.participants as p
      join public.activity_submissions as a on a.participant_id = p.id
      join public.event_control_settings as ecs on ecs.id = true
     where p.registration_status = 'approved'
       and a.review_status = 'approved'
       and a.activity_date between ecs.event_start_date and ecs.event_end_date
     group by p.id, ecs.min_distance_km
    having round(sum(a.distance_km), 2) >= greatest(4, ecs.min_distance_km)
  loop
    insert into public.participant_certificates(participant_id, issued_by, approved_km)
    values (item.participant_id, null, item.approved_km)
    on conflict (participant_id) do nothing;

    select pc.id
      into certificate_id
      from public.participant_certificates as pc
     where pc.participant_id = item.participant_id
       and pc.revoked_at is null;

    if certificate_id is not null then
      update public.participant_certificates
         set approved_km = item.approved_km,
             certificate_number = coalesce(certificate_number, 'VNT27-' || lpad(certificate_id::text, 6, '0'))
       where id = certificate_id;

      update public.participants as p
         set achievement_approved = true,
             achievement_approved_at = pc.issued_at,
             achievement_approved_by = pc.issued_by
        from public.participant_certificates as pc
       where p.id = item.participant_id
         and pc.id = certificate_id;
    end if;
  end loop;
end;
$backfill$;

-- The public wall returns only active, non-revoked finishers and respects public-name consent.
drop function if exists public.get_public_finisher_wall();

create function public.get_public_finisher_wall()
returns table (
  bib_number integer,
  display_name text,
  approved_km numeric,
  issued_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    p.bib_number,
    case when p.public_name_consent then p.full_name
         else 'Učesnik ' || right(p.participant_code, 4) end,
    c.approved_km,
    c.issued_at
  from public.participant_certificates as c
  join public.participants as p on p.id = c.participant_id
  join public.event_control_settings as ecs on ecs.id = true
  where c.revoked_at is null
    and p.registration_status = 'approved'
    and p.achievement_approved = true
    and c.approved_km >= greatest(4, ecs.min_distance_km)
  order by c.issued_at desc
  limit 100;
$function$;

revoke all on function public.get_public_finisher_wall() from public;
grant execute on function public.get_public_finisher_wall() to anon, authenticated;

notify pgrst, 'reload schema';
