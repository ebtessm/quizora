-- Quizora GitHub Pages / Supabase. Run in one transaction as the database owner.
-- Verify the demo session mapping and review linked UI changes before deployment.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

alter table public.sessions add column if not exists trainer_id uuid references auth.users(id);
create index if not exists qz_sessions_trainer_idx on public.sessions(trainer_id) where trainer_id is not null;

do $$
declare v_trainer uuid; v_sessions integer;
begin
  select u.id into strict v_trainer
  from auth.users u join public.instructors i on lower(i.email)=lower(u.email)
  where lower(u.email)='trainer@quizora.app' and i.role='trainer' and i.is_active is true;
  select count(*) into v_sessions from public.sessions s where s.group_id='G1'
    and ((s.id=1 and s.session_date=date '2026-11-30') or (s.id=2 and s.session_date=date '2026-12-01'))
    and (s.trainer_id is null or s.trainer_id=v_trainer);
  if v_sessions <> 2 then raise exception 'Expected two G1 demo sessions; nothing applied'; end if;
  update public.sessions set trainer_id=v_trainer where group_id='G1' and id in (1,2) and trainer_id is null;
end $$;

-- Protect the owner field from existing broad write rights on other session columns.
create or replace function public.qz_guard_session_trainer() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op='INSERT' then
    if new.trainer_id is null then return new; end if;
  elsif new.trainer_id is not distinct from old.trainer_id then
    return new;
  end if;
  if current_user in ('postgres','supabase_admin') then return new; end if;
  raise insufficient_privilege using message='لا يمكن تعديل ربط المدرب مباشرة.';
end $$;
revoke all on function public.qz_guard_session_trainer() from public;
drop trigger if exists qz_guard_session_trainer on public.sessions;
create trigger qz_guard_session_trainer before insert or update on public.sessions
for each row execute function public.qz_guard_session_trainer();

-- Account identity and authorization fields are administrator-managed, not directory fields.
revoke insert, update, delete on public.instructors from public, anon, authenticated;
drop policy if exists instr_write_instructor on public.instructors;
drop policy if exists qz_directory_read on public.instructors;
create policy qz_directory_read on public.instructors for select to authenticated
using (public.qz_role() in ('admin','supervisor','trainer','data_entry'));
drop policy if exists qz_directory_update on public.instructors;
create policy qz_directory_update on public.instructors for update to authenticated
using (public.qz_role() in ('admin','supervisor','data_entry'))
with check (public.qz_role() in ('admin','supervisor','data_entry'));
grant update (full_name, phone, code) on public.instructors to authenticated;

-- Keep login/account actions on the existing checked admin RPCs.
-- Add a restricted directory-only creation path. It cannot create a login or grant a role to an existing login.
create or replace function public.qz_add_directory_trainer(p_email text,p_name text,p_phone text,p_code text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.qz_require(array['admin','supervisor','data_entry']);
  if nullif(btrim(p_name),'') is null or coalesce(p_email,'') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'الاسم والبريد الصالح مطلوبان.';
  end if;
  if exists (select 1 from auth.users u where lower(u.email)=lower(btrim(p_email))) then
    raise exception 'البريد مرتبط بحساب دخول. تُراجع إدارة الحسابات.';
  end if;
  insert into public.instructors(email,full_name,phone,code,is_active,is_admin,role)
  values(lower(btrim(p_email)),btrim(p_name),nullif(btrim(p_phone),''),nullif(btrim(p_code),''),false,false,'trainer');
end $$;
revoke all on function public.qz_add_directory_trainer(text,text,text,text) from public, anon;
grant execute on function public.qz_add_directory_trainer(text,text,text,text) to authenticated;

create or replace function public.qz_owns_session(p_session_id bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.sessions s where s.id=p_session_id and s.trainer_id=auth.uid());
$$;
revoke all on function public.qz_owns_session(bigint) from public, anon;
grant execute on function public.qz_owns_session(bigint) to authenticated;

-- Remove earlier permissive policies by verified name. Keep the existing INSERT and trainee progress path until its design is settled.
drop policy if exists att_select_instructor on public.attempts;
drop policy if exists qz_attempts_staff_read on public.attempts;
create policy qz_attempts_staff_read on public.attempts for select to authenticated
using (public.qz_role() in ('admin','supervisor') or (public.qz_role()='trainer' and public.qz_owns_session(session_id)));
-- Only a role-checked RPC can delete from the app.
drop policy if exists att_delete_instructor on public.attempts;
revoke delete on public.attempts from public, anon, authenticated;

-- Reset submissions stay available; reading, closing and updating them is admin-only.
drop policy if exists pwreq_select on public.password_requests;
drop policy if exists pwreq_update on public.password_requests;
drop policy if exists qz_password_admin_read on public.password_requests;
drop policy if exists qz_password_admin_update on public.password_requests;
create policy qz_password_admin_read on public.password_requests for select to authenticated using (public.qz_role()='admin');
create policy qz_password_admin_update on public.password_requests for update to authenticated
using (public.qz_role()='admin') with check (public.qz_role()='admin');

-- Supervisor needs read-only audit access; keep admin-inbox access separate.
drop policy if exists audit_select_admin on public.audit_log;
drop policy if exists qz_audit_read on public.audit_log;
create policy qz_audit_read on public.audit_log for select to authenticated using (public.qz_role() in ('admin','supervisor'));
revoke insert, update, delete on public.audit_log from public, anon, authenticated;

-- Use the UUID primary key of the deployed attempts table.
create or replace function public.qz_delete_attempt_uuid(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.qz_require(array['admin','supervisor']);
  delete from public.attempts where id=p_id;
  if not found then raise exception 'المحاولة غير موجودة.'; end if;
end $$;
revoke all on function public.qz_delete_attempt_uuid(uuid) from public, anon;
grant execute on function public.qz_delete_attempt_uuid(uuid) to authenticated;

create or replace function public.qz_staff_scope() returns table(staff_role text, session_ids bigint[])
language sql stable security definer set search_path = '' as $$
  select public.qz_role(), coalesce((select array_agg(s.id order by s.id) from public.sessions s where s.trainer_id=auth.uid()), array[]::bigint[]);
$$;
revoke all on function public.qz_staff_scope() from public, anon;
grant execute on function public.qz_staff_scope() to authenticated;

-- Audit and inbox are written by internal server-side functions/triggers only.
revoke execute on function public.qz_log(text,text,text,jsonb) from public, anon, authenticated;
revoke execute on function public.qz_inbox(text,text,text,text,text) from public, anon, authenticated;
revoke select, update on public.password_requests from anon;
revoke insert on public.password_requests from public, anon, authenticated;
grant insert(user_ref) on public.password_requests to anon, authenticated;

-- Staff with operational rights can manage any record; instructors may manage only
-- attendance keyed to their sessions. Viewer has read access and no write rights.
drop policy if exists att_all_instructor on public.session_attendance;
drop policy if exists qz_attendance_read on public.session_attendance;
drop policy if exists qz_attendance_write on public.session_attendance;
create policy qz_attendance_read on public.session_attendance for select to authenticated
using (public.qz_role() in ('admin','supervisor','data_entry','viewer') or (public.qz_role()='trainer' and public.qz_owns_session(session_id)));
create policy qz_attendance_write on public.session_attendance for all to authenticated
using (public.qz_role() in ('admin','supervisor','data_entry') or (public.qz_role()='trainer' and public.qz_owns_session(session_id)))
with check (public.qz_role() in ('admin','supervisor','data_entry') or (public.qz_role()='trainer' and public.qz_owns_session(session_id)));

create or replace function public.qz_owns_group(p_group text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.sessions s where s.group_id=p_group and s.trainer_id=auth.uid());
$$;
revoke all on function public.qz_owns_group(text) from public, anon;
grant execute on function public.qz_owns_group(text) to authenticated;
drop policy if exists leaves_all_instructor on public.trainee_leaves;
drop policy if exists qz_leaves_read on public.trainee_leaves;
drop policy if exists qz_leaves_write on public.trainee_leaves;
create policy qz_leaves_read on public.trainee_leaves for select to authenticated
using (public.qz_role() in ('admin','supervisor','data_entry','viewer') or (public.qz_role()='trainer' and public.qz_owns_group(group_id)));
create policy qz_leaves_write on public.trainee_leaves for all to authenticated
using (public.qz_role() in ('admin','supervisor','data_entry'))
with check (public.qz_role() in ('admin','supervisor','data_entry'));

-- Both live uploaders use deterministic paths based on the session identifier.
-- Match the complete path and assignment; no client-supplied owner is trusted.
create or replace function public.qz_can_write_material(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.qz_role() in ('admin','supervisor','data_entry') or
    (public.qz_role()='trainer' and exists(select 1 from public.sessions s where s.trainer_id=auth.uid()
      and (p_name=s.group_id || '/s' || s.id::text || '.pdf' or p_name ~ ('^session-' || s.id::text || '-[A-Za-z0-9._-]+[.]pdf$'))));
$$;
revoke all on function public.qz_can_write_material(text) from public, anon;
grant execute on function public.qz_can_write_material(text) to authenticated;
drop policy if exists materials_insert on storage.objects;
drop policy if exists mat_insert on storage.objects;
drop policy if exists materials_update on storage.objects;
drop policy if exists mat_update on storage.objects;
drop policy if exists mat_delete on storage.objects;
drop policy if exists qz_material_insert on storage.objects;
drop policy if exists qz_material_update on storage.objects;
drop policy if exists qz_material_delete on storage.objects;
create policy qz_material_insert on storage.objects for insert to authenticated
with check (bucket_id='materials' and public.qz_can_write_material(name));
create policy qz_material_update on storage.objects for update to authenticated
using (bucket_id='materials' and public.qz_can_write_material(name))
with check (bucket_id='materials' and public.qz_can_write_material(name));
create policy qz_material_delete on storage.objects for delete to authenticated
using (bucket_id='materials' and public.qz_can_write_material(name));

-- Only assigned trainers may change their session; retain public reading of the timetable.
drop policy if exists sess_update_instructor on public.sessions;
drop policy if exists qz_sessions_update on public.sessions;
create policy qz_sessions_update on public.sessions for update to authenticated
using (public.qz_role() in ('admin','supervisor','data_entry') or (public.qz_role()='trainer' and trainer_id=auth.uid()))
with check (public.qz_role() in ('admin','supervisor','data_entry') or (public.qz_role()='trainer' and trainer_id=auth.uid()));

-- Trainers can use session codes only in their assigned sessions. Data entry
-- can see the roster needed for attendance but cannot issue or revoke codes.
drop policy if exists sc_update_instructor on public.session_codes;
drop policy if exists codes_instructor_read on public.session_codes;
drop policy if exists sc_insert_instructor on public.session_codes;
drop policy if exists qz_codes_read on public.session_codes;
drop policy if exists qz_codes_insert on public.session_codes;
drop policy if exists qz_codes_update on public.session_codes;
create policy qz_codes_read on public.session_codes for select to authenticated
using (public.qz_role() in ('admin','supervisor','data_entry') or (public.qz_role()='trainer' and public.qz_owns_session(session_id)));
create policy qz_codes_insert on public.session_codes for insert to authenticated
with check (public.qz_role() in ('admin','supervisor') or (public.qz_role()='trainer' and public.qz_owns_session(session_id)));
create policy qz_codes_update on public.session_codes for update to authenticated
using (public.qz_role() in ('admin','supervisor') or (public.qz_role()='trainer' and public.qz_owns_session(session_id)))
with check (public.qz_role() in ('admin','supervisor') or (public.qz_role()='trainer' and public.qz_owns_session(session_id)));
-- Administration sees the full rejection log. The anonymous insert from the gate stays intact.
drop policy if exists ca_select_instructor on public.code_attempts;
drop policy if exists qz_code_audit_read on public.code_attempts;
create policy qz_code_audit_read on public.code_attempts for select to authenticated
using (public.qz_role() in ('admin','supervisor'));

-- The uploader uses an existing SECURITY DEFINER RPC. It must independently enforce scope.
create or replace function public.set_session_material(p_session_id bigint,p_url text,p_page integer default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_url text := btrim(coalesce(p_url,''));
begin
  if public.qz_role() not in ('admin','supervisor','data_entry') and not
    (public.qz_role()='trainer' and public.qz_owns_session(p_session_id)) then
    raise insufficient_privilege using message='لا توجد صلاحية لتعديل مادة هذه الجلسة.';
  end if;
  if v_url !~* '^https://' or char_length(v_url)>1000 then raise exception 'رابط الملف غير صالح.'; end if;
  update public.sessions s set pdf_path=v_url,pdf_page=coalesce(p_page,s.pdf_page),material_available=true where s.id=p_session_id;
  if not found then raise exception 'الجلسة غير موجودة.'; end if;
  return jsonb_build_object('session_id',p_session_id,'url',v_url);
end $$;
revoke all on function public.set_session_material(bigint,text,integer) from public, anon;
grant execute on function public.set_session_material(bigint,text,integer) to authenticated;

-- Keep the trainer subjects editor but match metadata write permissions.
drop policy if exists isub_all_instructor on public.instructor_subjects;
drop policy if exists qz_directory_subject_read on public.instructor_subjects;
drop policy if exists qz_directory_subject_write on public.instructor_subjects;
create policy qz_directory_subject_read on public.instructor_subjects for select to authenticated
using (public.qz_role() in ('admin','supervisor','trainer','data_entry'));
create policy qz_directory_subject_write on public.instructor_subjects for all to authenticated
using (public.qz_role() in ('admin','supervisor','data_entry'))
with check (public.qz_role() in ('admin','supervisor','data_entry'));

commit;
