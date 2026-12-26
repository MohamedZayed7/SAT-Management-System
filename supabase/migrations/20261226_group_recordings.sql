-- Saved recording links belong to one group: lessonData[n].recs = {classId:{url,pass}}.
-- 1) Students only ever receive the link of their own group (one-line change inside app_load).
do $patch$
declare f text := pg_get_functiondef('public.app_load(text)'::regprocedure);
  a text := 'then x.value - ''sessNotes''';
begin
  if position('''recs''' in f)>0 then return; end if;
  if (length(f)-length(replace(f,a,'')))/length(a) <> 1 then raise exception 'app_load has changed: update this migration'; end if;
  execute replace(f, a, 'then (x.value - ''sessNotes'' - ''recs'')
                      || case when x.value->''recs'' ? pc then jsonb_build_object(''recs'', jsonb_build_object(pc, x.value->''recs''->pc)) else ''{}''::jsonb end');
end $patch$;

-- 2) Move the links saved for the December group (c_dec) out of the shared fields.
-- Lessons 8-39 were one number too high: the list was renumbered but the links were not.
-- Homework and book notes stay where they are. The old value is kept in app_data_backup.
create table if not exists app_data_backup(key text, value jsonb, note text, saved_at timestamptz default now());
alter table app_data_backup enable row level security;
revoke all on app_data_backup from anon, authenticated;

do $move$
declare d jsonb; o jsonb; k int; t text; txt text; note text; link text; pass text;
begin
  select value into o from app_data where key='lessonData' for update;
  if exists(select 1 from jsonb_each(o) x where x.value ? 'recs') then raise exception 'some links were already saved per group: check before moving'; end if;
  insert into app_data_backup(key,value,note) values('lessonData',o,'before moving December recording links');
  d := o;
  for k in select x.key::int from jsonb_each(o) x where x.key ~ '^\d+$' order by 1 loop
    txt := coalesce(o->(k::text)->>'recLink',''); note := coalesce(o->(k::text)->>'bookContent','');
    link := substring(txt from 'https?://\S+');
    if link is null then continue; end if;
    pass := coalesce(substring(txt from 'Passcode:\s*(\S+)'), substring(note from 'Passcode:\s*(\S+)'), '');
    d := jsonb_set(d, array[k::text], (d->(k::text)) || jsonb_build_object('recLink','',
           'bookContent', btrim(regexp_replace(note,'\s*Passcode:\s*\S+','','g'), E' \n')));
    t := (case when k between 8 and 39 then k-1 else k end)::text;
    if not d ? t then
      d := jsonb_set(d, array[t], '{"status":"pending","hwLink":"","hwMax":10,"bookContent":"","sessNotes":"","recLink":""}');
    end if;
    d := jsonb_set(d, array[t,'recs'], jsonb_build_object('c_dec', jsonb_build_object('url',link,'pass',pass)));
  end loop;
  update app_data set value=d, updated_at=now() where key='lessonData';
end $move$;
