-- New Year wishes wall: participant-token gated submissions, moderated publication and reactions.
create table if not exists public.new_year_wishes (
 id uuid primary key default gen_random_uuid(),
 participant_id uuid not null references public.participants(id) on delete cascade,
 participant_code text not null,
 wish_text text not null check(char_length(btrim(wish_text)) between 3 and 280),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(), reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null, unique(participant_id)
);
create index if not exists new_year_wishes_status_created_idx on public.new_year_wishes(status,created_at desc);
create table if not exists public.new_year_wish_reactions (
 id uuid primary key default gen_random_uuid(),
 wish_id uuid not null references public.new_year_wishes(id) on delete cascade,
 participant_id uuid not null references public.participants(id) on delete cascade,
 reaction text not null check(reaction in ('heart','clap','star')),
 created_at timestamptz not null default now(), unique(wish_id,participant_id)
);
create index if not exists new_year_wish_reactions_wish_idx on public.new_year_wish_reactions(wish_id);
alter table public.new_year_wishes enable row level security;
alter table public.new_year_wish_reactions enable row level security;
revoke all on public.new_year_wishes,public.new_year_wish_reactions from anon,authenticated;
grant select,update,delete on public.new_year_wishes to authenticated;
grant select on public.new_year_wish_reactions to authenticated;
create policy "Wish moderators can read all wishes" on public.new_year_wishes for select to authenticated using(public.has_event_admin_permission('wishes.moderate'));
create policy "Wish moderators can update wishes" on public.new_year_wishes for update to authenticated using(public.has_event_admin_permission('wishes.moderate')) with check(public.has_event_admin_permission('wishes.moderate'));
create policy "Wish moderators can delete wishes" on public.new_year_wishes for delete to authenticated using(public.has_event_admin_permission('wishes.moderate'));
create policy "Wish moderators can read reactions" on public.new_year_wish_reactions for select to authenticated using(public.has_event_admin_permission('wishes.moderate'));
create or replace function public.has_event_admin_permission(p_permission text)
returns boolean language sql stable security definer set search_path=public,pg_temp as $function$
 select public.is_event_super_admin() or exists(select 1 from public.event_admin_roles r where r.user_id=(select auth.uid())
 and (not exists(select 1 from auth.mfa_factors f where f.user_id=(select auth.uid()) and f.status='verified') or coalesce((select auth.jwt())->>'aal','aal1')='aal2')
 and ((r.role_key='registration_admin' and p_permission in ('participants.read','registrations.manage','diplomas.manage','clubs.manage','analytics.read','audit.read','activities.submit_manual','wishes.moderate'))
 or (r.role_key='activity_moderator' and p_permission in ('participants.read','activities.read','activities.review','analytics.read','audit.read','activities.submit_manual','wishes.moderate'))
 or (r.role_key='support' and p_permission in ('support.read','support.manage','participants.read','analytics.read','wishes.moderate'))
 or (r.role_key='auditor' and p_permission in ('participants.read','activities.read','support.read','analytics.read','audit.read','system.read'))
 or (r.role_key='read_only' and p_permission in ('participants.read','activities.read','support.read','analytics.read','audit.read','system.read'))));
$function$;
revoke all on function public.has_event_admin_permission(text) from public,anon;
grant execute on function public.has_event_admin_permission(text) to authenticated;
create or replace function public.submit_new_year_wish(p_participant_code text,p_access_token text,p_wish_text text)
returns jsonb language plpgsql security definer set search_path=public,extensions,pg_temp as $function$
declare v_participant public.participants%rowtype; v_wish_id uuid;
begin
 if p_wish_text is null or char_length(btrim(p_wish_text)) not between 3 and 280 then raise exception 'Želja mora sadržavati od 3 do 280 znakova.' using errcode='22023'; end if;
 select * into v_participant from public.participants where participant_code=upper(regexp_replace(coalesce(p_participant_code,''),'\\s','','g'))
 and access_token_hash=extensions.digest(convert_to(coalesce(p_access_token,''),'UTF8'),'sha256') and registration_status='approved' limit 1;
 if not found then raise exception 'Za slanje želje potrebna je važeća odobrena prijava.' using errcode='42501'; end if;
 insert into public.new_year_wishes(participant_id,participant_code,wish_text) values(v_participant.id,v_participant.participant_code,btrim(p_wish_text))
 on conflict(participant_id) do nothing returning id into v_wish_id;
 if v_wish_id is null then raise exception 'Već si poslao/la svoju želju. Svaki učesnik može poslati jednu želju.' using errcode='23505'; end if;
 return jsonb_build_object('id',v_wish_id,'status','pending');
end;$function$;
revoke all on function public.submit_new_year_wish(text,text,text) from public;
grant execute on function public.submit_new_year_wish(text,text,text) to anon,authenticated;
create or replace function public.get_public_new_year_wishes(p_limit integer default 60,p_offset integer default 0)
returns jsonb language sql stable security definer set search_path=public,pg_temp as $function$
 select jsonb_build_object('total',(select count(*) from public.new_year_wishes where status='approved'),
 'wishes',coalesce((select jsonb_agg(jsonb_build_object('id',w.id,'wish_text',w.wish_text,'participant_code',w.participant_code,'created_at',w.created_at,
 'heart_count',(select count(*) from public.new_year_wish_reactions r where r.wish_id=w.id and r.reaction='heart'),
 'clap_count',(select count(*) from public.new_year_wish_reactions r where r.wish_id=w.id and r.reaction='clap'),
 'star_count',(select count(*) from public.new_year_wish_reactions r where r.wish_id=w.id and r.reaction='star')) order by w.created_at desc)
 from (select * from public.new_year_wishes where status='approved' order by created_at desc limit greatest(1,least(coalesce(p_limit,60),100)) offset greatest(0,coalesce(p_offset,0))) w),'[]'::jsonb));
$function$;
revoke all on function public.get_public_new_year_wishes(integer,integer) from public;
grant execute on function public.get_public_new_year_wishes(integer,integer) to anon,authenticated;
create or replace function public.react_to_new_year_wish(p_participant_code text,p_access_token text,p_wish_id uuid,p_reaction text)
returns jsonb language plpgsql security definer set search_path=public,extensions,pg_temp as $function$
declare v_participant_id uuid;
begin
 if p_reaction not in ('heart','clap','star') then raise exception 'Reakcija nije podržana.' using errcode='22023'; end if;
 select id into v_participant_id from public.participants where participant_code=upper(regexp_replace(coalesce(p_participant_code,''),'\\s','','g'))
 and access_token_hash=extensions.digest(convert_to(coalesce(p_access_token,''),'UTF8'),'sha256') and registration_status='approved' limit 1;
 if v_participant_id is null then raise exception 'Za reakciju je potrebna važeća odobrena prijava.' using errcode='42501'; end if;
 if not exists(select 1 from public.new_year_wishes where id=p_wish_id and status='approved') then raise exception 'Ova želja trenutno nije dostupna.' using errcode='22023'; end if;
 insert into public.new_year_wish_reactions(wish_id,participant_id,reaction) values(p_wish_id,v_participant_id,p_reaction)
 on conflict(wish_id,participant_id) do update set reaction=excluded.reaction,created_at=now();
 return jsonb_build_object('success',true,'reaction',p_reaction);
end;$function$;
revoke all on function public.react_to_new_year_wish(text,text,uuid,text) from public;
grant execute on function public.react_to_new_year_wish(text,text,uuid,text) to anon,authenticated;
notify pgrst,'reload schema';
