
alter table public.activity_moderation_history add column if not exists actor_email text;
create or replace function private.log_activity_moderation_change()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare action text; changes_old jsonb:='{}'::jsonb; changes_new jsonb:='{}'::jsonb; actor_mail text;
begin
 if auth.uid() is not null then select email into actor_mail from auth.users where id=auth.uid(); end if;
 if TG_OP='INSERT' then
  insert into public.activity_moderation_history(activity_id,actor_id,actor_email,action_key,new_values)
  values(NEW.id,auth.uid(),actor_mail,'activity_submitted',jsonb_build_object('review_status',NEW.review_status,'distance_km',NEW.distance_km,'activity_date',NEW.activity_date));return NEW;
 end if;
 if NEW.review_status is distinct from OLD.review_status then action:='review_status_changed';changes_old:=changes_old||jsonb_build_object('review_status',OLD.review_status);changes_new:=changes_new||jsonb_build_object('review_status',NEW.review_status);end if;
 if NEW.review_note is distinct from OLD.review_note then action:=coalesce(action,'review_note_changed');changes_old:=changes_old||jsonb_build_object('review_note',OLD.review_note);changes_new:=changes_new||jsonb_build_object('review_note',NEW.review_note);end if;
 if NEW.distance_km is distinct from OLD.distance_km then action:=coalesce(action,'distance_changed');changes_old:=changes_old||jsonb_build_object('distance_km',OLD.distance_km);changes_new:=changes_new||jsonb_build_object('distance_km',NEW.distance_km);end if;
 if NEW.activity_date is distinct from OLD.activity_date then action:=coalesce(action,'activity_date_changed');changes_old:=changes_old||jsonb_build_object('activity_date',OLD.activity_date);changes_new:=changes_new||jsonb_build_object('activity_date',NEW.activity_date);end if;
 if NEW.assigned_to is distinct from OLD.assigned_to then action:=coalesce(action,'moderator_assigned');changes_old:=changes_old||jsonb_build_object('assigned_to',OLD.assigned_to);changes_new:=changes_new||jsonb_build_object('assigned_to',NEW.assigned_to);end if;
 if NEW.evidence_review_status is distinct from OLD.evidence_review_status or NEW.evidence_review_note is distinct from OLD.evidence_review_note then action:=coalesce(action,'evidence_review_changed');changes_old:=changes_old||jsonb_build_object('evidence_review_status',OLD.evidence_review_status,'evidence_review_note',OLD.evidence_review_note);changes_new:=changes_new||jsonb_build_object('evidence_review_status',NEW.evidence_review_status,'evidence_review_note',NEW.evidence_review_note);end if;
 if NEW.moderation_checklist is distinct from OLD.moderation_checklist then action:=coalesce(action,'moderation_checklist_updated');changes_old:=changes_old||jsonb_build_object('moderation_checklist',OLD.moderation_checklist);changes_new:=changes_new||jsonb_build_object('moderation_checklist',NEW.moderation_checklist);end if;
 if action is not null then insert into public.activity_moderation_history(activity_id,actor_id,actor_email,action_key,old_values,new_values,note) values(NEW.id,auth.uid(),actor_mail,action,changes_old,changes_new,NEW.review_note);end if;
 return NEW;
end $$;
revoke all on function private.log_activity_moderation_change() from public,anon,authenticated;
