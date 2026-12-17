drop function if exists public.admin_queue_email_campaign(text,text,text,timestamptz);
create or replace function public.admin_queue_email_campaign(p_audience text,p_subject text,p_message text,p_html_message text,p_scheduled_at timestamptz default null)
returns integer language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_count integer; v_campaign_id uuid := gen_random_uuid();
begin
 if auth.uid() is null or not public.is_event_super_admin() then raise exception 'Samo glavni administrator može slati e-mail kampanje.' using errcode='42501'; end if;
 if p_audience not in ('all','approved','pending') then raise exception 'Nepoznata grupa primalaca.'; end if;
 if length(btrim(coalesce(p_subject,''))) not between 3 and 140 then raise exception 'Naslov mora imati 3–140 znakova.'; end if;
 if length(btrim(coalesce(p_message,''))) not between 5 and 5000 then raise exception 'Poruka mora imati 5–5000 znakova.'; end if;
 if p_scheduled_at is not null and p_scheduled_at <= now()+interval '30 seconds' then raise exception 'Vrijeme slanja mora biti najmanje 30 sekundi u budućnosti.'; end if;
 insert into public.email_outbox(event_key,template_key,recipient_email,recipient_name,payload,scheduled_at)
 select 'organizer-campaign:'||v_campaign_id::text||':'||p.id::text,'organizer_campaign',lower(btrim(p.email)),p.full_name,jsonb_build_object('subject',btrim(p_subject),'message',btrim(p_message),'html_message',nullif(p_html_message,''),'campaign_id',v_campaign_id),p_scheduled_at
 from public.participants p where nullif(btrim(p.email),'') is not null and (p_audience='all' or p.registration_status=p_audience);
 get diagnostics v_count=row_count; return v_count;
end; $$;
revoke all on function public.admin_queue_email_campaign(text,text,text,text,timestamptz) from public,anon;
grant execute on function public.admin_queue_email_campaign(text,text,text,text,timestamptz) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('email-campaign-assets','email-campaign-assets',true,5242880,array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "Super admins upload campaign images" on storage.objects;
create policy "Super admins upload campaign images" on storage.objects for insert to authenticated with check (bucket_id='email-campaign-assets' and public.is_event_super_admin());
drop policy if exists "Super admins delete campaign images" on storage.objects;
create policy "Super admins delete campaign images" on storage.objects for delete to authenticated using (bucket_id='email-campaign-assets' and public.is_event_super_admin());
