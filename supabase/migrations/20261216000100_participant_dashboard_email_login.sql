-- Email-verified access for the private participant progress dashboard.
-- Only a high-entropy, short-lived bearer token is stored as a SHA-256 hash.
create table if not exists public.participant_dashboard_sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  participant_id uuid not null references public.participants(id) on delete cascade,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists participant_dashboard_sessions_participant_idx
  on public.participant_dashboard_sessions(participant_id, expires_at desc);
alter table public.participant_dashboard_sessions enable row level security;
revoke all on public.participant_dashboard_sessions from public, anon, authenticated;
grant select, insert, update, delete on public.participant_dashboard_sessions to service_role;

create or replace function public.participant_has_access(p_participant_id uuid, p_access_token text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.participants p
    where p.id = p_participant_id
      and p.access_token_hash = extensions.digest(convert_to(coalesce(p_access_token,''),'UTF8'),'sha256')
  ) or exists (
    select 1 from public.participant_dashboard_sessions s
    where s.participant_id = p_participant_id
      and s.token_hash = encode(extensions.digest(convert_to(coalesce(p_access_token,''),'UTF8'),'sha256'),'hex')
      and s.revoked_at is null
      and s.expires_at > now()
  );
$function$;
revoke all on function public.participant_has_access(uuid,text) from public, anon, authenticated;

-- Only names explicitly approved for public display are searchable in the directory.
create or replace function public.search_public_participant_directory(p_query text)
returns table(participant_code text, display_name text, bib_number integer)
language sql
stable
security definer
set search_path = ''
as $function$
  select p.participant_code,
         p.full_name,
         p.bib_number
  from public.participants p
  where p.registration_status = 'approved'
    and p.public_name_consent is true
    and length(trim(coalesce(p_query,''))) >= 2
    and p.full_name ilike '%' || trim(p_query) || '%'
  order by p.full_name
  limit 15;
$function$;
revoke all on function public.search_public_participant_directory(text) from public;
grant execute on function public.search_public_participant_directory(text) to anon, authenticated;

-- Existing private RPCs now accept either the original participant token or
-- an unexpired email-verified dashboard session token. Their return scopes stay unchanged.
do $migration$
declare
  v_name text;
  v_oid oid;
  v_definition text;
  v_updated text;
  v_signatures text[] := array[
    'get_participant_status(text,text)',
    'get_participant_profile(text,text)',
    'get_participant_badges(text,text)',
    'update_participant_profile(text,text,text,text,text,boolean)',
    'submit_activity_appeal(text,text,uuid,text)'
  ];
begin
  foreach v_name in array v_signatures loop
    v_oid := to_regprocedure('public.' || v_name);
    if v_oid is null then
      raise exception 'Required participant RPC is missing: %', v_name;
    end if;
    v_definition := pg_get_functiondef(v_oid);
    v_updated := v_definition;

    v_updated := replace(v_updated,
      'access_token_hash = extensions.digest(convert_to(coalesce(p_access_token, ''''), ''UTF8''), ''sha256'')',
      'public.participant_has_access(id, p_access_token)');
    v_updated := replace(v_updated,
      'access_token_hash=extensions.digest(convert_to(p_access_token,''UTF8''),''sha256'')',
      'public.participant_has_access(id, p_access_token)');
    v_updated := replace(v_updated,
      'p.access_token_hash = extensions.digest(convert_to(p_access_token, ''UTF8''), ''sha256'')',
      'public.participant_has_access(p.id, p_access_token)');
    v_updated := replace(v_updated,
      'access_token_hash = extensions.digest(convert_to(p_access_token,''UTF8''),''sha256'')',
      'public.participant_has_access(id, p_access_token)');

    if v_updated = v_definition then
      raise exception 'Could not safely update access check in %', v_name;
    end if;
    execute v_updated;
  end loop;
end;
$migration$;

-- Remove expired sessions periodically during normal session issuance.
