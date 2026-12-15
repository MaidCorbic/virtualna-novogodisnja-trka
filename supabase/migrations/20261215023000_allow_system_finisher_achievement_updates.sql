-- Allow trusted activity-submission triggers to maintain finisher achievement fields.
-- Direct participant edits still require the diplomas.manage permission.
create or replace function public.guard_participant_admin_updates()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if new.registration_status is distinct from old.registration_status
     or new.full_name is distinct from old.full_name
     or new.email is distinct from old.email
     or new.city is distinct from old.city
     or new.country is distinct from old.country
     or new.age is distinct from old.age
     or new.gender is distinct from old.gender
     or new.is_minor is distinct from old.is_minor
     or new.guardian_name is distinct from old.guardian_name
     or new.guardian_email is distinct from old.guardian_email
     or new.guardian_consent is distinct from old.guardian_consent
     or new.privacy_consent is distinct from old.privacy_consent
     or new.rules_consent is distinct from old.rules_consent
     or new.motivation_message is distinct from old.motivation_message
     or new.public_name_consent is distinct from old.public_name_consent then
    if not public.has_event_admin_permission('registrations.manage') then
      raise exception 'Nemaš ovlaštenje za uređivanje registracijskih i ličnih podataka.' using errcode='42501';
    end if;
  end if;

  if new.achievement_approved is distinct from old.achievement_approved
     or new.achievement_approved_at is distinct from old.achievement_approved_at
     or new.achievement_approved_by is distinct from old.achievement_approved_by then
    -- A nested trigger is the trusted database workflow that issues/recalculates
    -- finisher achievements after an activity insert/update/delete. A direct
    -- participant update remains protected by diplomas.manage.
    if pg_trigger_depth() <= 1
       and not public.has_event_admin_permission('diplomas.manage') then
      raise exception 'Nemaš ovlaštenje za upravljanje diplomama.' using errcode='42501';
    end if;
  end if;

  if new.club_name is distinct from old.club_name
     and not public.has_event_admin_permission('clubs.manage') then
    raise exception 'Nemaš ovlaštenje za uređivanje klubova.' using errcode='42501';
  end if;
  return new;
end;
$function$;
