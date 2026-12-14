-- "Parent last viewed" on the Students page.
-- 1) remember when a parent opens the private report link (WhatsApp report)
alter table report_links add column if not exists last_viewed_at timestamptz;
alter table report_links add column if not exists view_count int not null default 0;

-- report_public now notes the view (at most once every 10 minutes), so it is no longer STABLE
create or replace function public.report_public(p_rt text, p_days integer default 28)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare l report_links; today date := (now() at time zone 'Africa/Cairo')::date;
begin
  select * into l from report_links where token=p_rt;
  if not found then return null; end if;
  update report_links set last_viewed_at=now(), view_count=view_count+1
   where token=p_rt and (last_viewed_at is null or last_viewed_at < now()-interval '10 minutes');
  return report_data(l.student_id, today - greatest(1,least(coalesce(p_days,28),366)), today, l.note);
end $function$;

-- 2) login_activity also returns pv = latest of: parent portal login, parent portal activity, report link opened
create or replace function public.login_activity(p_token text)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare s auth_tokens := _staff(p_token);
begin
  return coalesce((select jsonb_object_agg(a.ref_id, jsonb_build_object(
      'last', a.last_login_at, 'count', a.login_count,
      'seen', (select max(t.last_seen_at) from auth_tokens t where t.kind='student' and t.ref_id=a.ref_id),
      'pv', nullif(greatest(
              coalesce(a.parent_last_login_at,'-infinity'),
              coalesce((select max(pt.last_seen_at) from parent_tokens pt where pt.student_id=a.ref_id),'-infinity'),
              coalesce((select max(r.last_viewed_at) from report_links r where r.student_id=a.ref_id),'-infinity')),'-infinity'::timestamptz)))
    from accounts a where a.kind='student'),'{}'::jsonb);
end $function$;
