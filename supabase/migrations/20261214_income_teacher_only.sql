-- Monthly "assistant work" income (app_data key 'income') is for the owner only.
-- Students and assistants never receive it, and only the teacher can save it.
CREATE OR REPLACE FUNCTION public.app_load_v2(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s auth_tokens := _sess(p_token); r jsonb;
begin
  update auth_tokens set last_seen_at=now() where token=p_token and (last_seen_at is null or last_seen_at < now()-interval '1 minute');
  r := app_load(p_token);
  if coalesce(s.role,'')<>'teacher' then
    r := r - 'income';
  end if;
  if s.kind='student' then
    r := jsonb_set(r, '{settings}', coalesce(r->'settings','{}'::jsonb) - 'rateCard');
    r := r || jsonb_build_object('myRate', _my_rate(s.ref_id));
  end if;
  return r;
end $function$;

CREATE OR REPLACE FUNCTION public.app_save(p_token text, p_key text, p_value jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s auth_tokens := _staff(p_token);
begin
  if p_key in ('payRequests','session','__strip_passwords') or p_key like 'student\_%' then raise exception 'not_allowed'; end if;
  if s.role='assistant' and p_key in ('teachers','payments','settings','income') then raise exception 'not_allowed'; end if;
  if p_key='income' and coalesce(s.role,'')<>'teacher' then raise exception 'not_allowed'; end if;
  if p_key='teachers' and not exists(select 1 from jsonb_array_elements(p_value) e where e->>'id'='t0') then raise exception 'owner_required'; end if;
  insert into app_data(key,value,updated_at) values (p_key,p_value,now())
  on conflict (key) do update set value=excluded.value, updated_at=now();
end $function$;
