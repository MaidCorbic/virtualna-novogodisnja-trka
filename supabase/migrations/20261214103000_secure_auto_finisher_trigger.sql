-- One authoritative trigger issues/revokes certificates as approved activity totals change.
create or replace function public.issue_finisher_certificate_on_activity_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_participant_id uuid;
  v_person public.participants%rowtype;
  v_settings public.event_control_settings%rowtype;
  v_km numeric(10,2);
  v_certificate public.participant_certificates%rowtype;
begin
  if tg_op = 'DELETE' then
    v_participant_id := old.participant_id;
  else
    v_participant_id := new.participant_id;
  end if;

  select ecs.* into v_settings
    from public.event_control_settings as ecs
   where ecs.id = true;
  if not found then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  select p.* into v_person
    from public.participants as p
   where p.id = v_participant_id
   for update;
  if not found or v_person.registration_status <> 'approved' then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  select coalesce(round(sum(a.distance_km), 2), 0)
    into v_km
    from public.activity_submissions as a
   where a.participant_id = v_participant_id
     and a.review_status = 'approved'
     and a.activity_date between v_settings.event_start_date and v_settings.event_end_date;

  if v_km >= greatest(4, v_settings.min_distance_km) then
    insert into public.participant_certificates(participant_id, issued_by, approved_km)
    values (v_participant_id, null, v_km)
    on conflict (participant_id) do nothing
    returning * into v_certificate;

    if not found then
      select pc.* into v_certificate
        from public.participant_certificates as pc
       where pc.participant_id = v_participant_id
       for update;
      if v_certificate.revoked_at is not null then
        if tg_op = 'DELETE' then return old; else return new; end if;
      end if;
      update public.participant_certificates
         set approved_km = v_km
       where id = v_certificate.id
       returning * into v_certificate;
    end if;

    if v_certificate.certificate_number is null then
      update public.participant_certificates
         set certificate_number = 'VNT27-' || lpad(v_certificate.id::text, 6, '0')
       where id = v_certificate.id
       returning * into v_certificate;
    end if;

    update public.participants
       set achievement_approved = true,
           achievement_approved_at = v_certificate.issued_at,
           achievement_approved_by = v_certificate.issued_by
     where id = v_participant_id;
  else
    update public.participants
       set achievement_approved = false,
           achievement_approved_at = null,
           achievement_approved_by = null
     where id = v_participant_id
       and achievement_approved = true;

    update public.participant_certificates
       set revoked_at = now()
     where participant_id = v_participant_id
       and revoked_at is null;
  end if;

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$function$;

revoke all on function public.issue_finisher_certificate_on_activity_change() from public, anon, authenticated;

drop trigger if exists reset_achievement_if_below_target_trigger on public.activity_submissions;
drop trigger if exists trg_auto_finisher_certificate on public.activity_submissions;
create trigger trg_auto_finisher_certificate
after insert or delete or update of review_status, distance_km, activity_date, participant_id
on public.activity_submissions
for each row execute function public.issue_finisher_certificate_on_activity_change();


revoke all on function public.reset_achievement_if_below_target() from public, anon, authenticated;
