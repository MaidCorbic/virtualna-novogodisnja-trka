-- Publish participant wishes immediately and allow owner edits for 15 minutes.
alter table public.new_year_wishes
  add column if not exists updated_at timestamptz not null default now();

-- Previously submitted wishes were waiting for moderation; the new wall is public by default.
update public.new_year_wishes
   set status='approved', updated_at=coalesce(updated_at,created_at)
 where status='pending' and participant_id is not null;

create or replace function public.submit_new_year_wish(p_participant_code text,p_access_token text,p_wish_text text)
returns jsonb language plpgsql security definer set search_path=public,extensions,pg_temp as $function$
declare v_participant public.participants%rowtype; v_wish_id uuid;
begin
 if p_wish_text is null or char_length(btrim(p_wish_text)) not between 3 and 280 then
  raise exception 'Želja mora sadržavati od 3 do 280 znakova.' using errcode='22023';
 end if;
 select * into v_participant from public.participants
 where participant_code=upper(regexp_replace(coalesce(p_participant_code,''),'[[:space:]]','','g'))
 and access_token_hash=extensions.digest(convert_to(coalesce(p_access_token,''),'UTF8'),'sha256')
 and registration_status='approved' limit 1;
 if not found then raise exception 'Za slanje želje potrebna je važeća odobrena prijava.' using errcode='42501'; end if;
 insert into public.new_year_wishes(participant_id,participant_code,wish_text,status,updated_at)
 values(v_participant.id,v_participant.participant_code,btrim(p_wish_text),'approved',now())
 on conflict(participant_id) do nothing returning id into v_wish_id;
 if v_wish_id is null then raise exception 'Već si poslao/la svoju želju. Možeš je urediti u roku od 15 minuta.' using errcode='23505'; end if;
 return jsonb_build_object('id',v_wish_id,'status','approved','created_at',now(),'editable_until',now()+interval '15 minutes');
end;$function$;
revoke all on function public.submit_new_year_wish(text,text,text) from public;
grant execute on function public.submit_new_year_wish(text,text,text) to anon,authenticated;

create or replace function public.get_my_new_year_wish_status(p_participant_code text,p_access_token text)
returns jsonb language plpgsql security definer set search_path=public,extensions,pg_temp as $function$
declare v_participant_id uuid; v_wish public.new_year_wishes%rowtype;
begin
 select id into v_participant_id from public.participants
 where participant_code=upper(regexp_replace(coalesce(p_participant_code,''),'[[:space:]]','','g'))
 and access_token_hash=extensions.digest(convert_to(coalesce(p_access_token,''),'UTF8'),'sha256')
 and registration_status='approved' limit 1;
 if v_participant_id is null then raise exception 'Za provjeru statusa želje potrebna je važeća odobrena prijava.' using errcode='42501'; end if;
 select * into v_wish from public.new_year_wishes where participant_id=v_participant_id limit 1;
 if not found then return jsonb_build_object('submitted',false); end if;
 return jsonb_build_object('submitted',true,'id',v_wish.id,'wish_text',v_wish.wish_text,'status',v_wish.status,
 'created_at',v_wish.created_at,'editable_until',v_wish.created_at+interval '15 minutes',
 'can_edit',now() <= v_wish.created_at+interval '15 minutes');
end;$function$;
revoke all on function public.get_my_new_year_wish_status(text,text) from public;
grant execute on function public.get_my_new_year_wish_status(text,text) to anon,authenticated;

create or replace function public.update_my_new_year_wish(p_participant_code text,p_access_token text,p_wish_text text)
returns jsonb language plpgsql security definer set search_path=public,extensions,pg_temp as $function$
declare v_participant_id uuid; v_wish public.new_year_wishes%rowtype;
begin
 if p_wish_text is null or char_length(btrim(p_wish_text)) not between 3 and 280 then
  raise exception 'Želja mora sadržavati od 3 do 280 znakova.' using errcode='22023';
 end if;
 select id into v_participant_id from public.participants
 where participant_code=upper(regexp_replace(coalesce(p_participant_code,''),'[[:space:]]','','g'))
 and access_token_hash=extensions.digest(convert_to(coalesce(p_access_token,''),'UTF8'),'sha256')
 and registration_status='approved' limit 1;
 if v_participant_id is null then raise exception 'Za izmjenu želje potrebna je važeća odobrena prijava.' using errcode='42501'; end if;
 update public.new_year_wishes set wish_text=btrim(p_wish_text),updated_at=now(),status='approved',reviewed_at=null,reviewed_by=null
 where participant_id=v_participant_id and created_at >= now()-interval '15 minutes'
 returning * into v_wish;
 if not found then raise exception 'Vrijeme za izmjenu želje je isteklo. Izmjena je moguća samo prvih 15 minuta nakon slanja.' using errcode='42501'; end if;
 return jsonb_build_object('success',true,'id',v_wish.id,'wish_text',v_wish.wish_text,'updated_at',v_wish.updated_at);
end;$function$;
revoke all on function public.update_my_new_year_wish(text,text,text) from public;
grant execute on function public.update_my_new_year_wish(text,text,text) to anon,authenticated;

-- Direct participant writes are revoked; only the token-verified RPC can change an owner's wish.
revoke insert,update,delete on public.new_year_wishes from anon,authenticated;
grant select,update,delete on public.new_year_wishes to authenticated;
notify pgrst,'reload schema';
