-- Applied to the live database on 2026-12-04.
-- app_load is only used internally by app_load_v2 (SECURITY DEFINER, runs as owner),
-- so it no longer needs to be callable from the web.
revoke execute on function public.app_load(text) from public, anon, authenticated;
-- Pin search_path so the function can't be tricked by objects in other schemas.
alter function public._lesson_allowed(jsonb, integer) set search_path = public;

-- To undo:
-- grant execute on function public.app_load(text) to anon, authenticated;
-- alter function public._lesson_allowed(jsonb, integer) reset search_path;
