-- "From Mr. Zayed" box: teacher messages + important SAT news (app_data key 'announcements').
-- Item: {id, kind:'msg'|'news', text, title, body, link, to:'all'|classId, pin, imp, until:'YYYY-MM-DD', at}
-- Students and parents only get items for everyone or for their own group, and never items past their 'until' date.

CREATE OR REPLACE FUNCTION public._announce_for(p_cid text, p_hid text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(e - 'to' order by e->>'at' desc),'[]'::jsonb)
    from app_data a, jsonb_array_elements(case when jsonb_typeof(a.value)='array' then a.value else '[]'::jsonb end) e
   where a.key='announcements'
     and (coalesce(e->>'until','')='' or e->>'until' >= to_char((now() at time zone 'Africa/Cairo')::date,'YYYY-MM-DD'))
     and (coalesce(e->>'to','') in ('','all')
          or (coalesce(p_cid,'')<>'' and e->>'to'=p_cid)
          or (coalesce(p_hid,'')<>'' and e->>'to'=p_hid));
$function$;
REVOKE ALL ON FUNCTION public._announce_for(text,text) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.app_load(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s auth_tokens := _sess(p_token); r jsonb := '{}'::jsonb; rec record; v jsonb; me jsonb; cid text; hid text; pc text;
begin
  if s.kind='student' then
    me := _profile('student', s.ref_id);
    cid := coalesce(me->>'classId',''); hid := coalesce(me->>'hostClassId','');
    pc := case when hid<>'' then hid else cid end;   -- whose lesson progress applies
  end if;
  for rec in select key, value from app_data where key not in ('payRequests','session','__strip_passwords') and key not like 'student\_%' loop
    v := rec.value;
    if rec.key='students' then
      select coalesce(jsonb_agg(e - 'pw'),'[]') into v from jsonb_array_elements(rec.value) e where s.kind='teacher' or e->>'id'=s.ref_id;
    elsif rec.key='teachers' then
      if s.kind<>'teacher' then continue; end if;
      select coalesce(jsonb_agg(e - 'pass'),'[]') into v from jsonb_array_elements(rec.value) e;
    elsif s.kind='student' then
      if rec.key='notifications' then continue; end if;
      if rec.key='announcements' then
        v := _announce_for(cid, hid);
      elsif rec.key='payments' then
        select coalesce(jsonb_agg(e),'[]') into v from jsonb_array_elements(rec.value) e where e->>'studentId'=s.ref_id;
      elsif rec.key='quizData' and jsonb_typeof(v)='object' then
        select coalesce(jsonb_object_agg(q.key, case when q.value->'scores'->s.ref_id is not null
            then (q.value - 'scores') || jsonb_build_object('scores', jsonb_build_object(s.ref_id, q.value->'scores'->s.ref_id))
            else q.value - 'scores' end),'{}') into v from jsonb_each(rec.value) q;
      elsif rec.key in ('examScores','testScores') and jsonb_typeof(v)='object' then
        select coalesce(jsonb_object_agg(x.key, jsonb_build_object(s.ref_id, x.value->s.ref_id)),'{}') into v from jsonb_each(rec.value) x where x.value ? s.ref_id;
      elsif rec.key='lessonData' and jsonb_typeof(v)='object' then
        select coalesce(jsonb_object_agg(x.key,
            case when (pc='' or coalesce(
                 (select value->pc->>x.key from app_data where key='classProgress'),
                 (select 'done' from app_data sa, jsonb_array_elements(sa.value) se
                   where sa.key='sessions' and se->>'classId'=pc and se->>'lessonNum'=x.key
                     and coalesce(se->>'date','')<>'' and ((se->>'date')||' '||coalesce(nullif(se->>'time',''),'00:00'))::timestamp <= (now() at time zone 'Africa/Cairo') limit 1)
               ) in ('done','progress'))
                      and _lesson_allowed(me, x.key::int) and _paid(s.ref_id, x.key::int, null)
                 then x.value - 'sessNotes'
                 else jsonb_build_object('status', x.value->'status', 'locked', true) end),'{}') into v
          from jsonb_each(rec.value) x where x.key ~ '^\d+$';
      elsif rec.key='sessRecords' and jsonb_typeof(v)='object' then
        select coalesce(jsonb_object_agg(x.key, jsonb_build_object(s.ref_id, x.value->s.ref_id)),'{}') into v from jsonb_each(rec.value) x where x.value ? s.ref_id;
      elsif rec.key='classProgress' and jsonb_typeof(v)='object' then
        v := jsonb_build_object(pc, coalesce(rec.value->pc,'{}'::jsonb));
      elsif rec.key='classes' and jsonb_typeof(v)='array' then
        select coalesce(jsonb_agg(jsonb_build_object('id',e->>'id','name',e->>'name','grade',e->>'grade','satDate',e->>'satDate','type',e->>'type')),'[]') into v
          from jsonb_array_elements(rec.value) e where e->>'id' in (cid,hid);
      elsif rec.key='sessions' and jsonb_typeof(v)='array' then
        select coalesce(jsonb_agg(case when coalesce(nullif(e->>'lessonNum','')::numeric,0)=0 or _paid(s.ref_id,(e->>'lessonNum')::numeric::int,null)
                                       then e - 'studentIds' else e - 'zoom' - 'rec' - 'recPass' - 'studentIds' end),'[]') into v
          from jsonb_array_elements(rec.value) e
          where (coalesce(e->'studentIds','[]'::jsonb) ? s.ref_id)
             or (coalesce(jsonb_array_length(e->'studentIds'),0)=0 and (
                  (cid<>'' and e->>'classId'=cid)
               or (hid<>'' and e->>'classId'=hid and _lesson_allowed(me, coalesce(nullif(e->>'lessonNum','')::numeric,0)::int))
               or (cid='' and coalesce(e->>'classId','')='' and coalesce(e->>'grade','')=coalesce(me->>'grade',''))));
      elsif rec.key='extras' and jsonb_typeof(v)='array' then
        select coalesce(jsonb_agg(case when _paid(s.ref_id,null,e->>'id') then e else e - 'zoom' - 'rec' - 'recPass' end),'[]') into v
          from jsonb_array_elements(rec.value) e
          where (cid<>'' and (e->'classIds') ? cid) or (hid<>'' and (e->'classIds') ? hid);
      end if;
    end if;
    r := r || jsonb_build_object(rec.key, v);
  end loop;
  return r;
end $function$;

CREATE OR REPLACE FUNCTION public.parent_view(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t parent_tokens; me jsonb; cid text; hid text; r jsonb; nxt jsonb; now_c timestamp := now() at time zone 'Africa/Cairo';
begin
  select * into t from parent_tokens where token=p_token and expires_at>now();
  if not found then return jsonb_build_object('error','not_logged_in'); end if;
  update parent_tokens set last_seen_at=now() where token=p_token and (last_seen_at is null or last_seen_at < now()-interval '2 minutes');
  me := _profile('student', t.student_id); if me is null then return jsonb_build_object('error','not_found'); end if;
  cid := coalesce(me->>'classId',''); hid := coalesce(me->>'hostClassId','');
  r := report_data(t.student_id, date '2020-01-01', (now() at time zone 'Africa/Cairo')::date, nullif(me->>'parentNote',''));
  select jsonb_build_object('date',x->>'date','time',x->>'time','title',x->>'title','lessonNum',x->>'lessonNum') into nxt
    from app_data a, jsonb_array_elements(a.value) x
   where a.key='sessions' and coalesce(x->>'date','')<>''
     and ((coalesce(x->'studentIds','[]'::jsonb) ? t.student_id) or (coalesce(jsonb_array_length(x->'studentIds'),0)=0 and x->>'classId' in (cid,hid) and x->>'classId'<>''))
     and ((x->>'date')||' '||coalesce(nullif(x->>'time',''),'00:00'))::timestamp >= now_c - interval '90 minutes'
   order by x->>'date', x->>'time' limit 1;
  return r || jsonb_build_object(
    'next', nxt,
    'announcements', _announce_for(cid, hid),
    'scores', coalesce((select jsonb_agg(jsonb_build_object('date',(created_at at time zone 'Africa/Cairo')::date,'test',test_name,'score',score) order by created_at)
                         from bb_results where student_id=t.student_id and status='approved' and score is not null),'[]'),
    'payments', jsonb_build_object(
       'rate', _my_rate(t.student_id),
       'rows', coalesce((select jsonb_agg(jsonb_build_object('date',e->>'date','amount',e->>'amount','lesson',e->>'lesson','extra',coalesce(e->>'extraId','')<>'') order by e->>'date' desc)
                          from app_data, jsonb_array_elements(value) e where key='payments' and e->>'studentId'=t.student_id
                           and coalesce(e->>'approved','true')<>'false' and coalesce(nullif(e->>'amount','')::numeric,0)>0),'[]'),
       'pending', (select count(*) from pay_requests where student_id=t.student_id and status='pending')),
    'grade', me->>'grade');
end $function$;
