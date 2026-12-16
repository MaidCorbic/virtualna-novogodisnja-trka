-- Permission for authenticated registration/activity admins to enter an activity manually.
create or replace function public.admin_get_my_permissions()
returns jsonb language plpgsql stable security definer
set search_path = public, pg_temp
as $function$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_permissions jsonb;
begin
  if v_uid is null then raise exception 'Potrebna je administratorska sesija.'; end if;
  if public.is_event_super_admin() then
    return jsonb_build_object('is_super_admin',true,'registrations.manage',true,'activities.review',true,'activities.submit_manual',true,'audit.read',true);
  end if;
  select role_key into v_role from public.admin_user_roles where user_id=v_uid;
  if v_role is null then raise exception 'Nema administratorskih ovlasti.'; end if;
  v_permissions := case v_role
    when 'registration_admin' then jsonb_build_object('registrations.manage',true,'activities.submit_manual',true,'audit.read',true)
    when 'activity_moderator' then jsonb_build_object('activities.review',true,'activities.submit_manual',true,'audit.read',true)
    when 'support' then jsonb_build_object('support.manage',true,'audit.read',true)
    when 'auditor' then jsonb_build_object('audit.read',true)
    when 'read_only' then jsonb_build_object('audit.read',true)
    else '{}'::jsonb end;
  return v_permissions;
end;
$function$;
revoke all on function public.admin_get_my_permissions() from public, anon;
grant execute on function public.admin_get_my_permissions() to authenticated;
