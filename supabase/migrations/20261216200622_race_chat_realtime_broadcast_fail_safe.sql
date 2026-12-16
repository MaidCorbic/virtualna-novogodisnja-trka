create or replace function public.broadcast_race_chat_change()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, realtime
as $function$
declare
  v_row jsonb;
begin
  v_row := case when TG_OP = 'DELETE' then to_jsonb(OLD) else to_jsonb(NEW) end;
  begin
    perform realtime.send(
      jsonb_build_object(
        'table', TG_TABLE_NAME,
        'operation', TG_OP,
        'record_id', coalesce(v_row ->> 'id', v_row ->> 'participant_id', v_row ->> 'guest_session_id')
      ),
      'chat_changed',
      'race-chat:main',
      true
    );
  exception when others then
    -- A first visitor may create a join event before any client has opened
    -- the Realtime topic for today's partition. Keep durable chat writes safe;
    -- the client polling fallback will still pick up the event.
    raise warning 'Race chat broadcast skipped: %', SQLERRM;
  end;
  return null;
end;
$function$;
revoke all on function public.broadcast_race_chat_change() from public, anon, authenticated;
