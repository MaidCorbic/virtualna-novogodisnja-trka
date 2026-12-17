-- Secure participant self-service profile access and change history.
create table if not exists public.participant_profile_change_log (
  id bigint generated always as identity primary key,
  participant_id uuid not null references public.participants(id) on delete cascade,
  changed_fields jsonb not null,
  changed_at timestamptz not null default now()
);
alter table public.participant_profile_change_log enable row level security;
revoke all on public.participant_profile_change_log from anon, authenticated;
grant select, insert on public.participant_profile_change_log to service_role;

create or replace function public.get_participant_profile(p_participant_code text,p_access_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_participant public.participants%rowtype;
begin
 if length(coalesce(p_access_token,'')) not between 32 and 200 then raise exception 'Podaci za pristup nisu ispravni.'; end if;
 select * into v_participant from public.participants
 where participant_code=upper(trim(p_participant_code))
 and access_token_hash=extensions.digest(convert_to(p_access_token,'UTF8'),'sha256');
 if not found then raise exception 'Podaci za pristup nisu ispravni.'; end if;
 return jsonb_build_object('participant_code',v_participant.participant_code,'full_name',v_participant.full_name,
 'email',v_participant.email,'city',v_participant.city,'country',v_participant.country,
 'club_name',v_participant.club_name,'age',v_participant.age,'gender',v_participant.gender,
 'public_name_consent',v_participant.public_name_consent,'registration_status',v_participant.registration_status,
 'created_at',v_participant.created_at);
end; $$;

create or replace function public.update_participant_profile(
 p_participant_code text,p_access_token text,p_city text,p_country text,p_club_name text,p_public_name_consent boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 v_participant public.participants%rowtype;
 v_changes jsonb := '{}'::jsonb;
 v_city text := nullif(trim(coalesce(p_city,'')),'');
 v_country text := nullif(trim(coalesce(p_country,'')),'');
 v_club text := nullif(trim(coalesce(p_club_name,'')),'');
begin
 if length(coalesce(p_access_token,'')) not between 32 and 200 then raise exception 'Podaci za pristup nisu ispravni.'; end if;
 if length(coalesce(p_city,''))>120 or length(coalesce(p_country,''))>120 or length(coalesce(p_club_name,''))>120 then
  raise exception 'Grad, država i klub mogu imati najviše 120 znakova.';
 end if;
 select * into v_participant from public.participants
 where participant_code=upper(trim(p_participant_code))
 and access_token_hash=extensions.digest(convert_to(p_access_token,'UTF8'),'sha256') for update;
 if not found then raise exception 'Podaci za pristup nisu ispravni.'; end if;
 if v_participant.city is distinct from v_city then v_changes:=v_changes||jsonb_build_object('city',jsonb_build_object('from',v_participant.city,'to',v_city)); end if;
 if v_participant.country is distinct from v_country then v_changes:=v_changes||jsonb_build_object('country',jsonb_build_object('from',v_participant.country,'to',v_country)); end if;
 if v_participant.club_name is distinct from v_club then v_changes:=v_changes||jsonb_build_object('club_name',jsonb_build_object('from',v_participant.club_name,'to',v_club)); end if;
 if v_participant.public_name_consent is distinct from coalesce(p_public_name_consent,false) then
  v_changes:=v_changes||jsonb_build_object('public_name_consent',jsonb_build_object('from',v_participant.public_name_consent,'to',coalesce(p_public_name_consent,false)));
 end if;
 if v_changes<>'{}'::jsonb then
  update public.participants set city=v_city,country=v_country,club_name=v_club,
   public_name_consent=coalesce(p_public_name_consent,false),updated_at=now() where id=v_participant.id;
  insert into public.participant_profile_change_log(participant_id,changed_fields) values(v_participant.id,v_changes);
 end if;
 return public.get_participant_profile(p_participant_code,p_access_token);
end; $$;

revoke all on function public.get_participant_profile(text,text) from public;
revoke all on function public.update_participant_profile(text,text,text,text,text,boolean) from public;
grant execute on function public.get_participant_profile(text,text) to anon,authenticated;
grant execute on function public.update_participant_profile(text,text,text,text,text,boolean) to anon,authenticated;
