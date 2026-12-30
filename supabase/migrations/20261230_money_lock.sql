-- Money lock: the teacher sets a code; until it is typed on a device, the server sends that device no
-- payments, income, prices, fees or payment notifications, and keeps those values safe when it saves.
-- Only a scrambled copy of the code is stored (private_settings, key 'money_lock').
-- Forgotten code: run  select _money_lock_clear();  from the Supabase SQL editor.

alter table public.auth_tokens add column if not exists money_ok  boolean not null default false; -- this login typed the code
alter table public.auth_tokens add column if not exists money_cut boolean not null default false; -- its last load had the money left out

create or replace function public._money_locked(s auth_tokens) returns boolean
 language sql stable security definer set search_path to 'public'
as $$ select s.kind='teacher' and not (s.money_ok and s.role='teacher') and exists(select 1 from private_settings where key='money_lock') $$;

create or replace function public._money_note(e jsonb) returns boolean
 language sql immutable set search_path to 'public'
as $$ select coalesce(e->>'type','')='payment' or coalesce(e->>'text','') ~* '(\mEGP\M|payment)' $$;

-- p_new with the listed fields put back exactly as they are in p_old
create or replace function public._money_keep(p_new jsonb, p_old jsonb, p_keys text[]) returns jsonb
 language sql immutable set search_path to 'public'
as $$ select (p_new - p_keys) || coalesce((select jsonb_object_agg(x.key, x.value) from jsonb_each(coalesce(p_old,'{}'::jsonb)) x where x.key = any(p_keys)),'{}'::jsonb) $$;

create or replace function public._money_signal() returns void
 language sql security definer set search_path to 'public'
as $$ insert into app_changes(key,changed_at) values ('money_lock',now()) on conflict (key) do update set changed_at=now() $$;

create or replace function public._money_lock_clear() returns void
 language plpgsql security definer set search_path to 'public'
as $$
begin
  delete from private_settings where key='money_lock';
  delete from login_fails where login like 'money:%';
  update auth_tokens set money_ok=false where money_ok;
  perform _money_signal();
end $$;

-- p_action: 'set' (first code), 'unlock' (this device), 'lock' (every device), 'remove' (needs the code)
create or replace function public.money_lock(p_token text, p_action text, p_code text default null) returns jsonb
 language plpgsql security definer set search_path to 'public','extensions'
as $$
declare s auth_tokens := _staff(p_token); h text; lk text := 'money:'||s.ref_id; f login_fails;
begin
  if s.role<>'teacher' then raise exception 'not_allowed' using errcode='42501'; end if;
  select value into h from private_settings where key='money_lock';
  if p_action='set' then
    if h is not null then return jsonb_build_object('error','already_set'); end if;
    if length(coalesce(p_code,'')) < 4 then return jsonb_build_object('error','too_short'); end if;
    insert into private_settings(key,value,updated_at) values ('money_lock',crypt(p_code,gen_salt('bf',10)),now()) on conflict (key) do nothing;
    if not found then return jsonb_build_object('error','already_set'); end if;
    update auth_tokens set money_ok=false where money_ok;
  elsif p_action='lock' then
    update auth_tokens set money_ok=false where money_ok;
  elsif p_action in ('unlock','remove') then
    if h is null then return jsonb_build_object('ok',true); end if;
    select * into f from login_fails where login=lk for update;
    if f.locked_until > now() then
      return jsonb_build_object('error','wait','seconds',ceil(extract(epoch from f.locked_until-now()))::int);
    end if;
    if crypt(coalesce(p_code,''),h)<>h then
      insert into login_fails(login,fails,locked_until) values (lk,1,null)
        on conflict (login) do update set
          fails = case when login_fails.locked_until is not null then 1 else login_fails.fails+1 end,
          locked_until = case when login_fails.locked_until is null and login_fails.fails+1>=5 then now()+interval '15 minutes' end
        returning * into f;
      return jsonb_build_object('error','wrong','left',greatest(0,5-f.fails));
    end if;
    delete from login_fails where login=lk;
    if p_action='remove' then perform _money_lock_clear();
    else update auth_tokens set money_ok=true where token=p_token; end if;
  else raise exception 'bad_action';
  end if;
  perform _money_signal();
  return jsonb_build_object('ok',true);
end $$;

create or replace function public.app_load_v2(p_token text) returns jsonb
 language plpgsql security definer set search_path to 'public'
as $$
declare s auth_tokens := _sess(p_token); r jsonb; cut boolean := _money_locked(s);
begin
  update auth_tokens set last_seen_at=now(), money_cut=cut where token=p_token
    and (last_seen_at is null or last_seen_at < now()-interval '1 minute' or money_cut is distinct from cut);
  r := app_load(p_token);
  if coalesce(s.role,'')<>'teacher' then
    r := r - 'income';
  end if;
  if s.kind='student' then
    r := jsonb_set(r, '{settings}', coalesce(r->'settings','{}'::jsonb) - 'rateCard');
    r := r || jsonb_build_object('myRate', _my_rate(s.ref_id));
  else
    if cut then
      r := (r - 'payments' - 'income') || jsonb_build_object(
        'settings', coalesce(r->'settings','{}'::jsonb) - array['rateCard','sessFee','courseFee','instapay','w1','w2','payInstr'],
        'students', (select coalesce(jsonb_agg(e.v - array['price','fee'] order by e.i),'[]') from jsonb_array_elements(coalesce(r->'students','[]')) with ordinality e(v,i)),
        'classes', (select coalesce(jsonb_agg(e.v - 'price' order by e.i),'[]') from jsonb_array_elements(coalesce(r->'classes','[]')) with ordinality e(v,i)),
        'notifications', (select coalesce(jsonb_agg(e.v order by e.i),'[]') from jsonb_array_elements(coalesce(r->'notifications','[]')) with ordinality e(v,i) where not _money_note(e.v)));
    end if;
    r := r || jsonb_build_object('moneyLock', case when cut then 'locked' when exists(select 1 from private_settings where key='money_lock') then 'open' else 'none' end);
  end if;
  return r;
end $$;

create or replace function public.app_save(p_token text, p_key text, p_value jsonb) returns void
 language plpgsql security definer set search_path to 'public'
as $$
declare s auth_tokens := _staff(p_token); old jsonb;
begin
  if p_key in ('payRequests','session','__strip_passwords') or p_key like 'student\_%' then raise exception 'not_allowed'; end if;
  if s.role='assistant' and p_key in ('teachers','payments','settings','income','lessonGrants') then raise exception 'not_allowed'; end if;
  if p_key='income' and coalesce(s.role,'')<>'teacher' then raise exception 'not_allowed'; end if;
  if p_key='teachers' and not exists(select 1 from jsonb_array_elements(p_value) e where e->>'id'='t0') then raise exception 'owner_required'; end if;
  -- this device never received the money fields: put them back instead of saving them as empty
  if (s.money_cut or _money_locked(s)) and p_key in ('payments','income','settings','students','classes','notifications') then
    if p_key in ('payments','income') then raise exception 'money_locked'; end if;
    select value into old from app_data where key=p_key for update;
    if p_key='settings' then
      p_value := _money_keep(p_value, old, array['rateCard','sessFee','courseFee','instapay','w1','w2','payInstr']);
    elsif p_key in ('students','classes') then
      select coalesce(jsonb_agg(_money_keep(e.v, (select o from jsonb_array_elements(coalesce(old,'[]')) o where o->>'id'=e.v->>'id' limit 1),
          case when p_key='students' then array['price','fee'] else array['price','priceMode'] end
            -- a group made while locked has no old copy: keep the price mode it was created with
            ) || case when p_key='classes' and e.v ? 'priceMode' and not exists(select 1 from jsonb_array_elements(coalesce(old,'[]')) o where o->>'id'=e.v->>'id')
                      then jsonb_build_object('priceMode',e.v->'priceMode') else '{}'::jsonb end
          order by e.i),'[]')
        into p_value from jsonb_array_elements(p_value) with ordinality e(v,i);
    else
      select coalesce(jsonb_agg(x.v order by x.v->>'id' desc),'[]') into p_value from (
        select e v from jsonb_array_elements(p_value) e where not _money_note(e)
        union all select o from jsonb_array_elements(coalesce(old,'[]')) o where _money_note(o)) x;
    end if;
  end if;
  insert into app_data(key,value,updated_at) values (p_key,p_value,now())
  on conflict (key) do update set value=excluded.value, updated_at=now();
end $$;

create or replace function public.pr_list(p_token text) returns setof pay_requests
 language plpgsql stable security definer set search_path to 'public'
as $$
declare s auth_tokens := _sess(p_token);
begin
  if _money_locked(s) then return; end if;
  return query select * from pay_requests where s.kind='teacher' or student_id=s.ref_id order by submitted_at;
end $$;

create or replace function public.pr_image(p_token text, p_id text) returns text
 language plpgsql stable security definer set search_path to 'public'
as $$
declare s auth_tokens := _sess(p_token); v text;
begin
  if _money_locked(s) then raise exception 'money_locked'; end if;
  if s.kind<>'teacher' and not exists(select 1 from pay_requests where id=p_id and student_id=s.ref_id) then raise exception 'not_allowed'; end if;
  select data into v from pay_request_images where id=p_id;
  if v is null then select data into v from pay_request_legacy_images where id=p_id; end if;
  return v;
end $$;

create or replace function public.pr_approve(p_token text, p_id text) returns pay_requests
 language plpgsql security definer set search_path to 'public'
as $$
declare s auth_tokens := _staff(p_token);
begin
  if s.role='assistant' then raise exception 'not_allowed'; end if;
  if _money_locked(s) then raise exception 'money_locked'; end if;
  return approve_pay_request(p_id);
end $$;

create or replace function public.pr_reject(p_token text, p_id text) returns pay_requests
 language plpgsql security definer set search_path to 'public'
as $$
declare s auth_tokens := _staff(p_token);
begin
  if s.role='assistant' then raise exception 'not_allowed'; end if;
  if _money_locked(s) then raise exception 'money_locked'; end if;
  return reject_pay_request(p_id);
end $$;

revoke execute on function public._money_locked(auth_tokens), public._money_note(jsonb), public._money_keep(jsonb,jsonb,text[]), public._money_signal(), public._money_lock_clear() from public, anon, authenticated;
grant execute on function public.money_lock(text,text,text) to anon, authenticated;
