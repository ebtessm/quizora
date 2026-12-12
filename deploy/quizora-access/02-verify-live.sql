-- Append inside the migration transaction, before COMMIT; the checks never
-- modify a row. In production, 23 existing attempts are all in the two demo sessions.
create temporary table qz_fixture_accounts on commit drop as
select lower(u.email) email,u.id, i.role from auth.users u join public.instructors i on lower(i.email)=lower(u.email)
where lower(u.email) in ('admin@quizora.app','supervisor@quizora.app','trainer@quizora.app','entry@quizora.app','viewer@quizora.app');
do $$
begin
  if (select count(*) from qz_fixture_accounts where (email,role) in (
    ('admin@quizora.app','admin'),('supervisor@quizora.app','supervisor'),('trainer@quizora.app','trainer'),
    ('entry@quizora.app','data_entry'),('viewer@quizora.app','viewer'))) <> 5 then
    raise exception 'Fixture account roles do not match the live test plan';
  end if;
end $$;
grant select on qz_fixture_accounts to authenticated;
set local role authenticated;
do $$
declare a record; n bigint; actual_scope bigint[];
begin
  for a in select * from qz_fixture_accounts order by role loop
    perform set_config('request.jwt.claims', jsonb_build_object('role','authenticated','sub',a.id,'email',a.email)::text,true);
    if public.qz_role() <> a.role then raise exception 'Wrong tested role: %', a.role; end if;
    select count(*) into n from public.attempts;
    if n <> (case when a.role in ('admin','supervisor','trainer') then 23 else 0 end) then raise exception 'Wrong attempts count for %: %',a.role,n; end if;
    select session_ids into actual_scope from public.qz_staff_scope();
    if a.role='trainer' and (actual_scope is distinct from array[1,2]::bigint[] or not public.qz_owns_session(1) or public.qz_owns_session(3)) then
      raise exception 'Trainer session scope does not match sessions 1 and 2';
    end if;
    if has_column_privilege(current_user,'public.instructors','role','UPDATE') or has_column_privilege(current_user,'public.instructors','is_active','UPDATE') or has_column_privilege(current_user,'public.instructors','email','UPDATE') then
      raise exception 'Protected account columns have direct write permission';
    end if;
    if has_table_privilege(current_user,'public.attempts','DELETE') then raise exception 'Direct delete privilege remains'; end if;
    if a.role <> 'admin' and (select count(*) from public.password_requests) <> 0 then raise exception 'Password requests are visible to %',a.role; end if;
    if a.role not in ('admin','supervisor') and (select count(*) from public.audit_log) <> 0 then raise exception 'Audit rows are visible to %',a.role; end if;
    if a.role not in ('admin','supervisor','data_entry','trainer') and public.qz_can_write_material('G1/s1.pdf') then raise exception 'Read-only account can write materials'; end if;
    if a.role='trainer' and (not public.qz_can_write_material('G1/s1.pdf') or public.qz_can_write_material('G1/s3.pdf')) then raise exception 'Trainer material scope is incorrect'; end if;
    if a.role not in ('admin','supervisor') then
      begin
        perform public.qz_delete_attempt_uuid(null);
        raise exception 'Non-privileged role reached the end of the deletion RPC';
      exception when others then
        if SQLERRM not in ('غير مصرح بهذا الإجراء','permission denied') and SQLSTATE <> '42501' then raise; end if;
      end;
    end if;
    raise notice '%: results=%; assigned=%; attendance=%; leaves=%; reset=%; audit=%; material-own=%; material-other=%; direct-role-write=no; direct-attempt-delete=no',
      a.role,n,actual_scope,(select count(*) from public.session_attendance),(select count(*) from public.trainee_leaves),
      (select count(*) from public.password_requests),(select count(*) from public.audit_log),public.qz_can_write_material('G1/s1.pdf'),public.qz_can_write_material('G1/s3.pdf');
  end loop;
end $$;
reset role;
do $$
begin
  if (select count(*) from public.attempts) <> 23 then raise exception 'Demo attempt count changed'; end if;
  if not exists (select 1 from public.trainee_leaves where id=3 and group_id='G1' and from_date=date '2027-02-02' and to_date=date '2027-02-02') then
    raise exception 'Demo leave 3 missing';
  end if;
end $$;
