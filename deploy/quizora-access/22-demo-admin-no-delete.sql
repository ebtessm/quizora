-- 22 — حساب العرض admin@talents.app: منع الحذف نهائيًا على مستوى القاعدة
-- الحساب بيفضل أدمن كامل في الإضافة والتعديل والقراءة، لكن أي حذف (محاولة، جلسة، مجموعة، حساب) يترفض.
-- الحماية على مستويين: دالة الحذف نفسها، وتريجر على الجدول يمنع أي مسار تاني (API مباشر أو دالة جديدة).

create or replace function public.qz_is_demo_admin()
returns boolean
language sql
stable
as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '') = 'admin@talents.app';
$$;

create or replace function public.qz_block_demo_delete()
returns trigger
language plpgsql
as $$
begin
  if public.qz_is_demo_admin() then
    raise exception 'حساب العرض لا يملك صلاحية الحذف.' using errcode = 'P0001';
  end if;
  return old;
end $$;

drop trigger if exists qz_no_delete_demo on public.attempts;
create trigger qz_no_delete_demo before delete on public.attempts
  for each row execute function public.qz_block_demo_delete();

drop trigger if exists qz_no_delete_demo on public.sessions;
create trigger qz_no_delete_demo before delete on public.sessions
  for each row execute function public.qz_block_demo_delete();

drop trigger if exists qz_no_delete_demo on public.groups;
create trigger qz_no_delete_demo before delete on public.groups
  for each row execute function public.qz_block_demo_delete();

drop trigger if exists qz_no_delete_demo on public.instructors;
create trigger qz_no_delete_demo before delete on public.instructors
  for each row execute function public.qz_block_demo_delete();

grant execute on function public.qz_is_demo_admin() to anon, authenticated;

CREATE OR REPLACE FUNCTION public.delete_group(p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.qz_require_role('admin');
  if public.qz_is_demo_admin() then raise exception 'حساب العرض لا يملك صلاحية الحذف.' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.groups g where g.id = p_id) then
    raise exception 'مجموعة غير معروفة: %', p_id;
  end if;
  if exists (select 1 from public.sessions s where s.group_id = p_id) then
    raise exception 'المجموعة فيها جلسات';
  end if;
  if exists (select 1 from public.session_codes c where c.group_id = p_id) then
    raise exception 'المجموعة فيها أكواد';
  end if;
  delete from public.groups where id = p_id;
  return jsonb_build_object('deleted', p_id);
end $function$
;

CREATE OR REPLACE FUNCTION public.delete_group_guarded(p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_sessions int; v_codes int; v_attempts int;
begin
  perform public.qz_require_role('admin');
  if public.qz_is_demo_admin() then raise exception 'حساب العرض لا يملك صلاحية الحذف.' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.groups g where g.id = p_id) then raise exception 'مجموعة غير معروفة: %', p_id; end if;
  select count(*) into v_sessions from public.sessions s where s.group_id = p_id;
  select count(*) into v_codes from public.session_codes c where c.group_id = p_id;
  select count(*) into v_attempts from public.attempts a where a.group_id = p_id;
  if v_attempts > 0 then
    update public.groups set archived_at = coalesce(archived_at, now()) where id = p_id;
    return jsonb_build_object('action','archived','sessions',v_sessions,'codes',v_codes,'attempts',v_attempts);
  end if;
  delete from public.attempt_drafts d where d.session_id in (select s.id from public.sessions s where s.group_id = p_id);
  delete from public.code_entries e where e.session_id in (select s.id from public.sessions s where s.group_id = p_id);
  delete from public.session_attendance t where t.session_id in (select s.id from public.sessions s where s.group_id = p_id);
  delete from public.session_audit u where u.session_id in (select s.id from public.sessions s where s.group_id = p_id);
  delete from public.session_codes c where c.group_id = p_id;
  delete from public.sessions s where s.group_id = p_id;
  delete from public.groups g where g.id = p_id;
  return jsonb_build_object('action','deleted','sessions',v_sessions,'codes',v_codes,'attempts',0);
end $function$
;

CREATE OR REPLACE FUNCTION public.delete_session(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_n int; v_codes int; v_q int;
begin
  perform public.qz_require_role('admin');
  if public.qz_is_demo_admin() then raise exception 'حساب العرض لا يملك صلاحية الحذف.' using errcode = 'P0001'; end if;
  select count(*) into v_n from attempts a where a.session_id = p_id;
  if v_n > 0 then
    raise exception 'لا يمكن حذف الجلسة: عليها % محاولة مسجلة.', v_n;
  end if;
  delete from code_entries ce where ce.code_id in (select id from session_codes where session_id = p_id);
  get diagnostics v_codes = row_count;
  delete from session_codes where session_id = p_id;
  delete from questions where session_id = p_id;
  get diagnostics v_q = row_count;
  delete from sessions where id = p_id;
  return jsonb_build_object('ok', true, 'deleted', p_id, 'codes', v_codes, 'questions', v_q);
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_delete_attempt(p_id bigint)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform qz_require(array['admin','supervisor']);
  if public.qz_is_demo_admin() then raise exception 'حساب العرض لا يملك صلاحية الحذف.' using errcode = 'P0001'; end if;
  delete from attempts where id = p_id;
  if not found then raise exception 'المحاولة غير موجودة'; end if;
  return 'ok';
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_delete_attempt_uuid(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform public.qz_require(array['admin','supervisor']);
  if public.qz_is_demo_admin() then raise exception 'حساب العرض لا يملك صلاحية الحذف.' using errcode = 'P0001'; end if;
  delete from public.attempts where id=p_id;
  if not found then raise exception 'المحاولة غير موجودة.'; end if;
end $function$
;