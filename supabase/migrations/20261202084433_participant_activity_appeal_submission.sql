alter table public.activity_appeals alter column created_by drop not null;
alter table public.activity_appeals add column if not exists submission_source text not null default 'admin';
alter table public.activity_appeals drop constraint if exists activity_appeals_submission_source_check;
alter table public.activity_appeals add constraint activity_appeals_submission_source_check check(submission_source in ('admin','participant'));

drop policy if exists "Activity reviewers can record appeals" on public.activity_appeals;
create policy "Activity reviewers can record appeals" on public.activity_appeals for insert to authenticated
 with check (public.has_event_admin_permission('activities.review') and created_by=(select auth.uid())
  and submission_source='admin' and exists(select 1 from public.activity_submissions a where a.id=activity_id and a.participant_id=participant_id));
create unique index if not exists activity_appeals_one_open_per_activity_idx on public.activity_appeals(activity_id)
 where status in ('pending','in_review');

create or replace function public.submit_activity_appeal(p_participant_code text,p_access_token text,p_activity_id uuid,p_appeal_message text)
returns uuid language plpgsql security definer set search_path=public,extensions,pg_temp as $function$
declare v_participant_id uuid;v_appeal_id uuid;
begin
 if p_participant_code is null or p_access_token is null or char_length(trim(p_appeal_message)) not between 10 and 1500 then
  raise exception 'Podaci za žalbu nisu ispravni.';
 end if;
 select p.id into v_participant_id from public.participants p where p.participant_code=upper(trim(p_participant_code))
  and p.access_token_hash=extensions.digest(convert_to(p_access_token,'UTF8'),'sha256');
 if v_participant_id is null then raise exception 'Podaci za provjeru nisu ispravni.' using errcode='42501'; end if;
 if not exists(select 1 from public.activity_submissions a where a.id=p_activity_id and a.participant_id=v_participant_id and a.review_status='rejected') then
  raise exception 'Žalba je moguća samo za odbijenu aktivnost.';
 end if;
 insert into public.activity_appeals(activity_id,participant_id,appeal_message,status,created_by,submission_source)
 values(p_activity_id,v_participant_id,trim(p_appeal_message),'pending',null,'participant') returning id into v_appeal_id;
 return v_appeal_id;
exception when unique_violation then raise exception 'Za ovu aktivnost već postoji žalba koja čeka razmatranje.';
end;$function$;
revoke all on function public.submit_activity_appeal(text,text,uuid,text) from public;
grant execute on function public.submit_activity_appeal(text,text,uuid,text) to anon,authenticated;

create or replace function public.get_participant_status(p_participant_code text,p_access_token text)
returns jsonb language plpgsql stable security definer set search_path=public,extensions,pg_temp as $function$
declare v_participant public.participants%rowtype;v_pending integer;v_approved integer;v_total numeric(10,2);v_history jsonb;
begin
 select * into v_participant from public.participants where participant_code=upper(trim(p_participant_code))
  and access_token_hash=extensions.digest(convert_to(coalesce(p_access_token,''),'UTF8'),'sha256');
 if not found then raise exception 'Podaci za provjeru nisu ispravni.'; end if;
 select count(*) filter(where review_status='pending'),count(*) filter(where review_status='approved'),
  coalesce(sum(distance_km) filter(where review_status='approved'),0)
 into v_pending,v_approved,v_total from public.activity_submissions where participant_id=v_participant.id;
 select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'activity_type',s.activity_type,'distance_km',s.distance_km,
  'activity_date',s.activity_date,'review_status',s.review_status,'review_note',s.review_note,'appeal_status',ap.status,
  'submitted_at',s.created_at) order by s.activity_date desc,s.created_at desc),'[]'::jsonb)
 into v_history from public.activity_submissions s left join lateral
  (select a.status from public.activity_appeals a where a.activity_id=s.id order by a.created_at desc limit 1) ap on true
 where s.participant_id=v_participant.id;
 return jsonb_build_object('participant_code',v_participant.participant_code,
  'display_name',case when v_participant.public_name_consent is true then v_participant.full_name else 'Učesnik '||v_participant.participant_code end,
  'registration_status',v_participant.registration_status,'club_name',v_participant.club_name,
  'pending_activities',v_pending,'approved_activities',v_approved,'approved_kilometres',v_total,
  'remaining_kilometres',greatest(0,4-v_total),'achievement_approved',(v_participant.achievement_approved and v_total>=4),
  'verification_id',case when v_participant.achievement_approved and v_total>=4 then v_participant.verification_id else null end,
  'activity_history',v_history);
end;$function$;
revoke all on function public.get_participant_status(text,text) from public;
grant execute on function public.get_participant_status(text,text) to anon,authenticated;
