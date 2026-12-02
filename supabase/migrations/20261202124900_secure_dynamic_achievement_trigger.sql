-- The achievement-maintenance trigger must read the private settings row under its fixed owner context.
create or replace function public.reset_achievement_if_below_target()
returns trigger language plpgsql security definer set search_path=''
as $$
declare
 v_participant_id uuid:=coalesce(new.participant_id,old.participant_id);
 v_total numeric(10,2);
 s public.event_control_settings%rowtype;
begin
 select * into s from public.event_control_settings where id=true;
 if not found then return coalesce(new,old); end if;
 select coalesce(sum(distance_km),0) into v_total from public.activity_submissions
 where participant_id=v_participant_id and review_status='approved'
 and activity_date between s.event_start_date and s.event_end_date;
 if v_total<s.min_distance_km then
  update public.participants set achievement_approved=false,achievement_approved_at=null,achievement_approved_by=null
  where id=v_participant_id and achievement_approved=true;
 end if;
 return coalesce(new,old);
end;
$$;
