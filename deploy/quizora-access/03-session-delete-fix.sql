-- Fix: deleting a session that already has generated codes failed on the
-- session_codes -> sessions foreign key. The function now clears the session's
-- codes, code entries and questions first, keeping the attempts guard.
create or replace function public.delete_session(p_id bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare v_n int; v_codes int; v_q int;
begin
  perform public.qz_require_role('admin');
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
end $function$;
