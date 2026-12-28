-- Open lessons without a payment (app_data key 'lessonGrants').
-- Shape: {classId:{lessonNum:{from:11, all:true, ids:["110"]}}}
--   from = taught in the same session as that lesson: whoever can open lesson `from` gets this one too, with its recording
--   all  = opened by the teacher for the whole group;  ids = opened for these students only
-- Grants open the recording and homework only. Live Zoom links still need a payment.
-- Payments are never touched. Students only receive {n:{from,open}} for their own group.
-- app_load / app_save are patched in place so other pending changes to them are kept.

CREATE OR REPLACE FUNCTION public._lesson_manual(me jsonb, p_cid text, n integer)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select coalesce((select coalesce(g->'ids','[]'::jsonb) ? (me->>'id')
                       or (coalesce(g->>'all','')='true' and _lesson_allowed(me, n))
    from (select value->p_cid->(n::text) g from app_data where key='lessonGrants') t), false);
$function$;

CREATE OR REPLACE FUNCTION public._lesson_granted(me jsonb, p_cid text, n integer)
 RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare f int;
begin
  if _lesson_manual(me, p_cid, n) then return true; end if;
  select nullif(value->p_cid->(n::text)->>'from','')::int into f from app_data where key='lessonGrants';
  if f is null or not _lesson_allowed(me, n) then return false; end if;
  if _lesson_manual(me, p_cid, f) then return true; end if;
  return _paid(me->>'id', f, null) and coalesce(
      (select value->p_cid->>(f::text) from app_data where key='classProgress'),
      (select 'done' from app_data a, jsonb_array_elements(a.value) e
        where a.key='sessions' and e->>'classId'=p_cid and e->>'lessonNum'=f::text and coalesce(e->>'date','')<>''
          and ((e->>'date')||' '||coalesce(nullif(e->>'time',''),'00:00'))::timestamp <= (now() at time zone 'Africa/Cairo') limit 1),
      'pending') in ('done','progress');
end $function$;

-- May this student watch the recording of a session they did not pay for?
CREATE OR REPLACE FUNCTION public._rec_granted(me jsonb, p_cid text, p_sess jsonb)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select coalesce(p_cid,'')<>'' and p_sess->>'classId'=p_cid and exists(
    select 1 from app_data a, jsonb_each(coalesce(a.value->p_cid,'{}'::jsonb)) g
     where a.key='lessonGrants' and g.key ~ '^\d+$' and p_sess->>'lessonNum' in (g.key, g.value->>'from')
       and _lesson_manual(me, p_cid, g.key::int));
$function$;

CREATE OR REPLACE FUNCTION public._my_grants(me jsonb, p_cid text)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select jsonb_build_object(p_cid, coalesce((select jsonb_object_agg(g.key,
      jsonb_strip_nulls(jsonb_build_object('from', g.value->'from', 'open', _lesson_granted(me, p_cid, g.key::int))))
    from app_data a, jsonb_each(coalesce(a.value->p_cid,'{}'::jsonb)) g where a.key='lessonGrants' and g.key ~ '^\d+$'),'{}'::jsonb));
$function$;

REVOKE ALL ON FUNCTION public._lesson_manual(jsonb,text,integer), public._lesson_granted(jsonb,text,integer),
  public._rec_granted(jsonb,text,jsonb), public._my_grants(jsonb,text) FROM public, anon, authenticated;

do $patch$
declare f text; p text[]; pairs text[][] := array[
  ['case when (pc='''' or coalesce(',
   'case when _lesson_granted(me, pc, x.key::int) or (pc='''' or coalesce('],
  ['then e - ''studentIds'' else e - ''zoom'' - ''rec'' - ''recPass'' - ''studentIds'' end',
   'then e - ''studentIds'' when _rec_granted(me, pc, e) then e - ''zoom'' - ''studentIds'' else e - ''zoom'' - ''rec'' - ''recPass'' - ''studentIds'' end'],
  ['elsif rec.key=''classes'' and',
   'elsif rec.key=''lessonGrants'' then
        v := _my_grants(me, pc);
      elsif rec.key=''classes'' and']];
begin
  f := pg_get_functiondef('public.app_load(text)'::regprocedure);
  if position('lessonGrants' in f)=0 then
    foreach p slice 1 in array pairs loop
      if (length(f)-length(replace(f,p[1],'')))/length(p[1]) <> 1 then raise exception 'app_load has changed: update this migration'; end if;
      f := replace(f, p[1], p[2]);
    end loop;
    execute f;
  end if;
  f := pg_get_functiondef('public.app_save(text,text,jsonb)'::regprocedure);
  if position('lessonGrants' in f)=0 then
    if position('''teachers'',''payments'',''settings'',''income''' in f)=0 then raise exception 'app_save has changed: update this migration'; end if;
    execute replace(f, '''teachers'',''payments'',''settings'',''income''', '''teachers'',''payments'',''settings'',''income'',''lessonGrants''');
  end if;
end $patch$;
