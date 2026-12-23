-- Sign-up page (/join): new families leave their details; only staff can read them.
create table if not exists public.signups(
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null, phone text not null, grade text not null,
  who text not null, before text not null default '', lang text not null default 'ar',
  sat_date date, status text not null default 'new' check (status in ('new','contacted','added'))
);
create index if not exists signups_created_idx on public.signups(created_at desc);
alter table public.signups enable row level security;
revoke all on public.signups from anon, authenticated;

-- Live updates for the teacher (writes only the word 'signups' to app_changes, no personal data)
drop trigger if exists signups_signal on public.signups;
create trigger signups_signal after insert or update on public.signups for each row execute function public._signal();

-- Public: the only thing a visitor can do is add a row. The answer never says whether a number was already there.
create or replace function public.signup_submit(p jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_name text := regexp_replace(trim(coalesce(p->>'name','')),'\s+',' ','g');
  v_phone text := coalesce(p->>'phone','');
  v_grade text := coalesce(p->>'grade','');
  v_who text := case when p->>'who'='student' then 'student' else 'parent' end;
  v_before text := case when p->>'before' in ('yes','no') then p->>'before' else '' end;
  v_lang text := case when p->>'lang'='en' then 'en' else 'ar' end;
  v_sat date := case when p->>'sat' ~ '^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|1\d|2[0-8])$' then (p->>'sat')::date end;
begin
  if coalesce(p->>'website','')<>'' then return jsonb_build_object('ok',true); end if;  -- hidden field: only robots fill it
  if length(v_name) not between 5 and 80 then return jsonb_build_object('error','name'); end if;
  if v_phone !~ '^[1-9]\d{8,14}$' then return jsonb_build_object('error','phone'); end if;
  if v_grade not in ('10','11','12') then return jsonb_build_object('error','grade'); end if;
  perform pg_advisory_xact_lock(hashtext('signup_submit'));
  -- same student sent twice: refresh the waiting row instead of adding another
  update signups set grade=v_grade, who=v_who, before=v_before, lang=v_lang, updated_at=now()
    where phone=v_phone and lower(name)=lower(v_name) and sat_date is not distinct from v_sat and status<>'added';
  if found then return jsonb_build_object('ok',true); end if;
  -- spam limits (also protect the free database): 5 per number a day, 60 an hour, 300 a day in total
  if (select count(*) from signups where phone=v_phone and created_at>now()-interval '1 day')>=5
    or (select count(*) from signups where created_at>now()-interval '1 hour')>=60
    or (select count(*) from signups where created_at>now()-interval '1 day')>=300 then
    return jsonb_build_object('error','busy'); end if;
  insert into signups(name,phone,grade,who,before,lang,sat_date) values (v_name,v_phone,v_grade,v_who,v_before,v_lang,v_sat);
  return jsonb_build_object('ok',true);
end $function$;

create or replace function public.signup_list(p_token text)
 returns setof signups language plpgsql stable security definer set search_path to 'public'
as $function$
declare s auth_tokens := _staff(p_token);
begin
  return query select * from signups order by created_at desc limit 300;
end $function$;

-- p_status: new / contacted / added, or 'delete' to erase the row for good
create or replace function public.signup_set(p_token text, p_id uuid, p_status text)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare s auth_tokens := _staff(p_token);
begin
  if p_status='delete' then delete from signups where id=p_id;
  elsif p_status in ('new','contacted','added') then update signups set status=p_status, updated_at=now() where id=p_id;
  else raise exception 'not_allowed'; end if;
end $function$;

revoke all on function public.signup_submit(jsonb), public.signup_list(text), public.signup_set(text,uuid,text) from public;
grant execute on function public.signup_submit(jsonb), public.signup_list(text), public.signup_set(text,uuid,text) to anon, authenticated;
