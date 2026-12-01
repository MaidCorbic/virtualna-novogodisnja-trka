
-- Restrict destructive operations to the role responsible for the relevant workflow.
create or replace function public.admin_delete_participant(p_participant_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_proof_paths jsonb; v_photo_paths jsonb; v_activity_count integer;
begin
 if coalesce(public.has_event_admin_permission('registrations.manage'),false) is not true then
   raise exception 'Nemaš ovlaštenje za brisanje prijave učesnika.' using errcode='42501';
 end if;
 select coalesce(jsonb_agg(a.proof_object_path) filter(where a.proof_object_path is not null),'[]'::jsonb),
        coalesce(jsonb_agg(a.photo_object_path) filter(where a.photo_object_path is not null),'[]'::jsonb),
        count(*)::integer
 into v_proof_paths,v_photo_paths,v_activity_count
 from public.activity_submissions a where a.participant_id=p_participant_id;
 delete from public.participants p where p.id=p_participant_id;
 if not found then raise exception 'Prijava učesnika nije pronađena.'; end if;
 return jsonb_build_object('deleted',true,'activities_deleted',v_activity_count,'proof_paths',v_proof_paths,'photo_paths',v_photo_paths);
end;
$function$;
revoke all on function public.admin_delete_participant(uuid) from public,anon;
grant execute on function public.admin_delete_participant(uuid) to authenticated;

drop policy if exists "Event admins can delete contact messages" on public.contact_messages;
create policy "Support admins can delete contact messages" on public.contact_messages for delete to authenticated
using (public.has_event_admin_permission('support.manage'));

notify pgrst,'reload schema';
