revoke all on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer,text)
  from public, anon, authenticated;
grant execute on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean,integer,text)
  to service_role;
notify pgrst, 'reload schema';
