create table if not exists public.activity_moderation_history (
 id uuid primary key default gen_random_uuid(), activity_id uuid not null references public.activity_submissions(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete set null, action_key text not null, note text,
 old_values jsonb not null default '{}'::jsonb, new_values jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index if not exists activity_moderation_history_activity_created_idx on public.activity_moderation_history(activity_id,created_at desc);
alter table public.activity_moderation_history enable row level security;
drop policy if exists "Activity admins read moderation history" on public.activity_moderation_history;
create policy "Activity admins read moderation history" on public.activity_moderation_history for select to authenticated using(public.has_event_admin_permission('activities.read'));
revoke all on public.activity_moderation_history from anon,authenticated;
grant select on public.activity_moderation_history to authenticated;
alter table public.activity_submissions add column if not exists moderation_checklist jsonb not null default '{}'::jsonb, add column if not exists moderation_checklist_by uuid references auth.users(id) on delete set null, add column if not exists moderation_checklist_at timestamptz;
create or replace function private.log_activity_moderation_change()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare action text; changes_old jsonb:='{}'::jsonb; changes_new jsonb:='{}'::jsonb;
begin
 if TG_OP='INSERT' then
  insert into public.activity_moderation_history(activity_id,actor_id,action_key,new_values) values(NEW.id,auth.uid(),'activity_submitted',jsonb_build_object('review_status',NEW.review_status,'distance_km',NEW.distance_km,'activity_date',NEW.activity_date));return NEW;
 end if;
 if NEW.review_status is distinct from OLD.review_status then action:='review_status_changed';changes_old:=changes_old||jsonb_build_object('review_status',OLD.review_status);changes_new:=changes_new||jsonb_build_object('review_status',NEW.review_status);end if;
 if NEW.review_note is distinct from OLD.review_note then action:=coalesce(action,'review_note_changed');changes_old:=changes_old||jsonb_build_object('review_note',OLD.review_note);changes_new:=changes_new||jsonb_build_object('review_note',NEW.review_note);end if;
 if NEW.distance_km is distinct from OLD.distance_km then action:=coalesce(action,'distance_changed');changes_old:=changes_old||jsonb_build_object('distance_km',OLD.distance_km);changes_new:=changes_new||jsonb_build_object('distance_km',NEW.distance_km);end if;
 if NEW.activity_date is distinct from OLD.activity_date then action:=coalesce(action,'activity_date_changed');changes_old:=changes_old||jsonb_build_object('activity_date',OLD.activity_date);changes_new:=changes_new||jsonb_build_object('activity_date',NEW.activity_date);end if;
 if NEW.assigned_to is distinct from OLD.assigned_to then action:=coalesce(action,'moderator_assigned');changes_old:=changes_old||jsonb_build_object('assigned_to',OLD.assigned_to);changes_new:=changes_new||jsonb_build_object('assigned_to',NEW.assigned_to);end if;
 if NEW.evidence_review_status is distinct from OLD.evidence_review_status or NEW.evidence_review_note is distinct from OLD.evidence_review_note then action:=coalesce(action,'evidence_review_changed');changes_old:=changes_old||jsonb_build_object('evidence_review_status',OLD.evidence_review_status,'evidence_review_note',OLD.evidence_review_note);changes_new:=changes_new||jsonb_build_object('evidence_review_status',NEW.evidence_review_status,'evidence_review_note',NEW.evidence_review_note);end if;
 if NEW.moderation_checklist is distinct from OLD.moderation_checklist then action:=coalesce(action,'moderation_checklist_updated');changes_old:=changes_old||jsonb_build_object('moderation_checklist',OLD.moderation_checklist);changes_new:=changes_new||jsonb_build_object('moderation_checklist',NEW.moderation_checklist);end if;
 if action is not null then insert into public.activity_moderation_history(activity_id,actor_id,action_key,old_values,new_values,note) values(NEW.id,auth.uid(),action,changes_old,changes_new,NEW.review_note);end if;
 return NEW;
end $$;
revoke all on function private.log_activity_moderation_change() from public,anon,authenticated;
drop trigger if exists activity_moderation_history_trigger on public.activity_submissions;
create trigger activity_moderation_history_trigger after insert or update on public.activity_submissions for each row execute function private.log_activity_moderation_change();
create or replace function public.admin_bulk_update_activities(p_activity_ids uuid[],p_action text,p_note text default null,p_assignee uuid default null)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare affected integer:=0;
begin
 if not public.has_event_admin_permission('activities.review') then raise exception 'Nemaš dozvolu za moderaciju aktivnosti.' using errcode='42501';end if;
 if p_activity_ids is null or cardinality(p_activity_ids)=0 or cardinality(p_activity_ids)>100 then raise exception 'Odaberi od 1 do 100 aktivnosti.';end if;
 if p_action not in ('approve','reject','pending','assign','unassign') then raise exception 'Nepoznata grupna radnja.';end if;
 if p_action='reject' and char_length(btrim(coalesce(p_note,'')))<3 then raise exception 'Za odbijanje je obavezno obrazloženje.';end if;
 if p_action in ('assign','unassign') and not public.is_event_super_admin() then raise exception 'Dodjelu moderatora može mijenjati samo glavni administrator.' using errcode='42501';end if;
 if p_action='assign' and (p_assignee is null or not exists(select 1 from public.event_admins where user_id=p_assignee)) then raise exception 'Odabrani moderator nema administratorski pristup.';end if;
 if p_action in ('approve','reject','pending') then
  update public.activity_submissions set review_status=case p_action when 'approve' then 'approved' when 'reject' then 'rejected' else 'pending' end,
   review_note=case when p_action='reject' then left(btrim(p_note),500) else null end,reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now() where id=any(p_activity_ids);
 else update public.activity_submissions set assigned_to=case when p_action='assign' then p_assignee else null end,assigned_at=case when p_action='assign' then now() else null end,assigned_by=case when p_action='assign' then auth.uid() else null end,updated_at=now() where id=any(p_activity_ids);end if;
 get diagnostics affected=row_count;return jsonb_build_object('updated',affected,'requested',cardinality(p_activity_ids),'action',p_action);
end $$;
revoke all on function public.admin_bulk_update_activities(uuid[],text,text,uuid) from public,anon;grant execute on function public.admin_bulk_update_activities(uuid[],text,text,uuid) to authenticated;
create or replace function public.admin_activity_risk_overview()
returns table(participant_id uuid,full_name text,participant_code text,rejected_count bigint,duplicate_count bigint,suspicious_count bigint,open_appeals bigint,total_activities bigint)
language sql security invoker set search_path=pg_catalog,public as $$
 select p.id,p.full_name,p.participant_code,count(*) filter(where a.review_status='rejected'),
 count(*) filter(where a.evidence_fingerprint is not null and exists(select 1 from public.activity_submissions other where other.evidence_fingerprint=a.evidence_fingerprint and other.id<>a.id)),
 count(*) filter(where a.evidence_review_status='suspicious'),
 (select count(*) from public.activity_appeals ap where ap.participant_id=p.id and ap.status in('pending','in_review')),count(a.id)
 from public.participants p join public.activity_submissions a on a.participant_id=p.id
 where public.has_event_admin_permission('activities.read') group by p.id,p.full_name,p.participant_code
 having count(*) filter(where a.review_status='rejected')>=2 or count(*) filter(where a.evidence_review_status='suspicious')>0
 or count(*) filter(where a.evidence_fingerprint is not null and exists(select 1 from public.activity_submissions other where other.evidence_fingerprint=a.evidence_fingerprint and other.id<>a.id))>0
 or (select count(*) from public.activity_appeals ap where ap.participant_id=p.id and ap.status in('pending','in_review'))>0
 order by count(*) filter(where a.review_status='rejected') desc,count(a.id) desc limit 200
$$;
revoke all on function public.admin_activity_risk_overview() from public,anon;grant execute on function public.admin_activity_risk_overview() to authenticated;