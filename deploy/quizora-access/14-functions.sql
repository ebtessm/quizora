-- Quizora rebuild pack, step 5 of 8: every function in public (60 functions).
-- These carry the permission matrix (qz_require_role and the delete/create guards),
-- trainer name lookup (qz_trainer_names), staff scoping (qz_staff_scope) and the
-- session delete fix that clears codes and questions first.
-- Run after 13-indexes.sql; functions are replaced, so re-running is safe.

CREATE OR REPLACE FUNCTION public.answer_is_correct(q questions, resp jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case q.qtype
    when 'fill' then
      public.normalize_answer(coalesce(resp ->> 'text', '')) <> ''
      and public.normalize_answer(coalesce(resp ->> 'text', '')) = any (
        select public.normalize_answer(v)
          from jsonb_array_elements_text(
                 (case when jsonb_typeof(q.answer_json) = 'array'
                        then q.answer_json
                        when q.answer_json is null then '[]'::jsonb
                        else jsonb_build_array(q.answer_json #>> '{}') end)
                 || (case when jsonb_typeof(q.accepted) = 'array'
                          then q.accepted else '[]'::jsonb end)
               ) as v
      )
    when 'multi' then
      coalesce(array_length(public.int_list(q.answer_json), 1), 0) > 0
      and (select array_agg(x order by x) from unnest(public.int_list(coalesce(resp -> 'chosen', resp -> 'order'))) as x)
          is not distinct from
          (select array_agg(y order by y) from unnest(public.int_list(q.answer_json)) as y)
    when 'order' then
      coalesce(array_length(public.int_list(q.answer_json), 1), 0) > 0
      and coalesce(
            public.int_list(coalesce(resp -> 'chosen', resp -> 'order')) = public.int_list(q.answer_json),
            false)
    else
      case when (resp ->> 'chosen') ~ '^[0-9]+$'
           then (resp ->> 'chosen')::int = coalesce(
                  case when jsonb_typeof(q.answer_json) = 'number'
                       then (q.answer_json #>> '{}')::int
                       else q.answer_index end, -1)
           else false end
  end
$function$
;

CREATE OR REPLACE FUNCTION public.attempts_after_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.answers(attempt_id, question_id, chosen_index, chosen_json, is_correct)
  select new.id,
         q.id,
         case when q.qtype in ('single', 'tf') and (e.value ->> 'chosen') ~ '^[0-9]+$'
              then (e.value ->> 'chosen')::int end,
         e.value - 'question_id',
         coalesce(public.answer_is_correct(q, e.value), false)
    from jsonb_array_elements(new.answers) as e
    join public.questions q
      on q.id = (e.value ->> 'question_id')::bigint
     and q.session_id = new.session_id;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION public.attempts_before_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  hdr      text;
  v_total  int;
  v_score  int;
begin
  hdr := public.device_header();
  if hdr <> '' then
    begin
      new.device_id := hdr::uuid;
    exception when others then
      null; -- ترويسة غير صالحة: نبقي القيمة المرسلة
    end;
  end if;

  new.trainee_name := btrim(new.trainee_name);

  select count(*),
         count(*) filter (where public.answer_is_correct(q, e.value))
    into v_total, v_score
    from jsonb_array_elements(new.answers) as e
    join public.questions q
      on q.id = (e.value ->> 'question_id')::bigint
     and q.session_id = new.session_id;

  new.total := coalesce(v_total, 0);
  new.score := coalesce(v_score, 0);
  new.submitted_at := now();
  if new.duration_seconds is null or new.duration_seconds < 0 then
    new.duration_seconds := 0;
  end if;
  if new.duration_seconds > 86400 then
    new.duration_seconds := 86400;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.create_group(p_name text, p_start text DEFAULT NULL::text, p_minutes integer DEFAULT 45)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_name  text;
  v_start time;
  v_n     int;
  v_id    text;
  v_try   int := 0;
begin
  perform public.qz_require_role('admin','supervisor','data_entry');

  v_name := btrim(coalesce(p_name, ''));
  if v_name = '' then
    raise exception 'اسم المجموعة مطلوب';
  end if;
  if char_length(v_name) > 60 then
    raise exception 'اسم المجموعة طويل';
  end if;
  if exists (select 1 from public.groups g where lower(btrim(g.name)) = lower(v_name)) then
    raise exception 'الاسم مستخدم بالفعل: %', v_name;
  end if;

  v_start := coalesce(nullif(btrim(coalesce(p_start, '')), '')::time, time '10:00');
  if p_minutes is null or p_minutes < 5 or p_minutes > 600 then
    raise exception 'مدة غير معقولة: %', p_minutes;
  end if;

  loop
    v_try := v_try + 1;
    select coalesce(max((regexp_replace(g.id, '\D', '', 'g'))::int), 0) + 1 into v_n
    from public.groups g
    where g.id ~ '^G[0-9]+$';
    v_id := 'G' || v_n::text;
    begin
      insert into public.groups (id, name, sort_order, start_time, duration_minutes)
      values (v_id, v_name,
              (select coalesce(max(g.sort_order), 0) + 1 from public.groups g),
              v_start, p_minutes);
      exit;
    exception when unique_violation then
      if v_try >= 5 then
        raise;
      end if;
    end;
  end loop;

  return jsonb_build_object('id', v_id, 'name', v_name,
                            'start_time', to_char(v_start, 'HH24:MI'),
                            'duration_minutes', p_minutes);
end $function$
;

CREATE OR REPLACE FUNCTION public.create_group_dated(p_name text, p_start text DEFAULT NULL::text, p_minutes integer DEFAULT 45, p_date date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v jsonb; v_id text;
begin
  v := public.create_group(p_name, p_start, p_minutes);
  v_id := coalesce(v->>'id', v->>'group');
  if v_id is null then
    select g.id into v_id from public.groups g where btrim(g.name) = btrim(p_name) order by g.id desc limit 1;
  end if;
  if p_date is not null and v_id is not null then
    update public.groups set start_date = p_date where id = v_id;
  end if;
  return v;
end $function$
;

CREATE OR REPLACE FUNCTION public.create_session(p_group text, p_subject text, p_instructor text, p_date date, p_start text DEFAULT NULL::text, p_minutes integer DEFAULT 45, p_title text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_day int; v_start time; v_end time; v_id bigint; v_wd text; v_sub text;
begin
  perform public.qz_require_role('admin','supervisor','data_entry');
  if p_date is null then raise exception 'التاريخ مطلوب'; end if;
  if not exists (select 1 from groups g where g.id = p_group) then raise exception 'المجموعة غير موجودة'; end if;
  select s.name into v_sub from subjects s where s.id = p_subject;
  if v_sub is null then raise exception 'المادة غير موجودة'; end if;
  select coalesce(max(day_no), 0) + 1 into v_day from sessions where group_id = p_group;
  v_start := coalesce(nullif(btrim(coalesce(p_start, '')), '')::time, time '10:00');
  v_end := v_start + (coalesce(p_minutes, 45) || ' minutes')::interval;
  v_wd := case extract(isodow from p_date) when 1 then 'الاثنين' when 2 then 'الثلاثاء' when 3 then 'الأربعاء'
          when 4 then 'الخميس' when 5 then 'الجمعة' when 6 then 'السبت' else 'الأحد' end;
  insert into sessions (group_id, day_no, session_date, weekday, start_time, end_time, subject_id, instructor, title, phase)
  values (p_group, v_day, p_date, v_wd, v_start, v_end, p_subject,
          coalesce(nullif(btrim(coalesce(p_instructor, '')), ''), ''), coalesce(nullif(btrim(coalesce(p_title, '')), ''), v_sub), 'session')
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'day_no', v_day);
end $function$
;

CREATE OR REPLACE FUNCTION public.delete_group(p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.qz_require_role('admin');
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

CREATE OR REPLACE FUNCTION public.device_header()
 RETURNS text
 LANGUAGE sql
 STABLE
AS $function$
  select coalesce((nullif(current_setting('request.headers', true), '')::jsonb) ->> 'x-device-id', '');
$function$
;

CREATE OR REPLACE FUNCTION public.gen_session_codes(p_session_id bigint, p_count integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_group text;
  v_day   int;
  v_code  text;
  v_n     int := 0;
begin
  if not public.is_instructor() then
    raise exception 'not instructor' using errcode = '42501';
  end if;
  if p_count is null or p_count < 1 or p_count > 300 then
    raise exception 'bad count';
  end if;
  select s.group_id, s.day_no into v_group, v_day
  from public.sessions s where s.id = p_session_id;
  if v_group is null then
    raise exception 'unknown session';
  end if;
  for i in 1..p_count loop
    loop
      v_code := v_group || '-' || lpad(v_day::text, 2, '0') || '-'
                || lpad((floor(random() * 10000))::int::text, 4, '0');
      exit when not exists (select 1 from public.session_codes c where c.code = v_code);
    end loop;
    insert into public.session_codes (code, kind, session_id, group_id)
    values (v_code, 'seat', p_session_id, v_group);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $function$
;

CREATE OR REPLACE FUNCTION public.import_sessions(p_group text, p_rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r        jsonb;
  v_date   date;
  v_subj   text;
  v_instr  text;
  v_min    int;
  v_start  time;
  v_end    time;
  v_dayno  int;
  v_gstart time;
  v_gdur   int;
  v_wd     text;
  v_id     bigint;
  v_ins    int := 0;
  v_skip   int := 0;
  v_ids    bigint[] := '{}';
begin
  perform public.qz_require_role('admin','supervisor','data_entry');
  if not exists (select 1 from public.groups g where g.id = p_group) then
    raise exception 'مجموعة غير معروفة: %', p_group;
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'البيانات ليست قائمة صفوف';
  end if;

  select s.start_time into v_gstart
  from public.sessions s where s.group_id = p_group
  order by s.day_no limit 1;

  select coalesce(g.start_time, v_gstart, time '10:00'), coalesce(g.duration_minutes, 45)
    into v_gstart, v_gdur
  from public.groups g where g.id = p_group;

  for r in select * from jsonb_array_elements(p_rows) loop
    v_date := (r ->> 'date')::date;
    v_subj := public.import_subject_id(r ->> 'material');
    if v_subj is null then
      raise exception 'مادة غير معروفة: %', coalesce(r ->> 'material', '');
    end if;
    v_instr := btrim(coalesce(r ->> 'instructor', ''));
    if v_instr = '' then
      raise exception 'المدرب مطلوب في كل صف';
    end if;
    v_min := coalesce(nullif(r ->> 'minutes', '')::int, v_gdur, 45);
    if v_min < 5 or v_min > 600 then
      raise exception 'مدة غير معقولة: %', v_min;
    end if;
    v_start := nullif(r ->> 'start', '')::time;
    v_end   := nullif(r ->> 'end', '')::time;
    if v_start is null then
      v_start := coalesce(v_gstart, time '10:00');
    end if;
    if v_end is null then
      v_end := v_start + make_interval(mins => v_min);
    end if;

    if exists (select 1 from public.sessions s
               where s.group_id = p_group
                 and s.session_date = v_date
                 and s.subject_id = v_subj) then
      v_skip := v_skip + 1;
      continue;
    end if;

    select coalesce(max(s.day_no), 0) + 1 into v_dayno
    from public.sessions s where s.group_id = p_group;

    v_wd := case extract(isodow from v_date)
      when 1 then 'الاثنين'
      when 2 then 'الثلاثاء'
      when 3 then 'الأربعاء'
      when 4 then 'الخميس'
      when 5 then 'الجمعة'
      when 6 then 'السبت'
      else 'الأحد'
    end;

    insert into public.sessions
      (group_id, day_no, session_date, weekday, start_time, end_time,
       subject_id, instructor, title, has_test, material_available)
    values
      (p_group, v_dayno, v_date, v_wd, v_start, v_end,
       v_subj, v_instr,
       (select coalesce(su.short_name, su.name) from public.subjects su where su.id = v_subj),
       false, false)
    returning id into v_id;

    v_ins := v_ins + 1;
    v_ids := v_ids || v_id;
  end loop;

  return jsonb_build_object('inserted', v_ins, 'skipped', v_skip, 'ids', to_jsonb(v_ids));
end $function$
;

CREATE OR REPLACE FUNCTION public.import_subject_id(p_material text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case lower(btrim(coalesce(p_material, '')))
    when 'windows'    then 'windows'
    when 'word'       then 'word'
    when 'excel'      then 'excel'
    when 'powerpoint' then 'powerpoint'
    when 'e-mail'     then 'email'
    when 'email'      then 'email'
    else null
  end
$function$
;

CREATE OR REPLACE FUNCTION public.int_list(j jsonb)
 RETURNS integer[]
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(array_agg(v::int order by ord), '{}')
    from jsonb_array_elements_text(
           case when jsonb_typeof(j) = 'array' then j else '[]'::jsonb end
         ) with ordinality as t(v, ord)
   where v ~ '^-?[0-9]+$';
$function$
;

CREATE OR REPLACE FUNCTION public.is_instructor()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.instructors i
    where lower(i.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$function$
;

CREATE OR REPLACE FUNCTION public.normalize_answer(t text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  with a as (
    select regexp_replace(lower(coalesce(t, '')), '<[^>]*>', ' ', 'g') as s
  ), b as (
    select translate(s, 'أإآٱىةئؤ', 'اااايهيو') as s from a
  ), c as (
    select regexp_replace(s, '[\s\+\-_]', '', 'g') as s from b
  )
  select regexp_replace(s, '[' || E'\u00A0\u200B\u200C\u200D\u200E\u200F\u202A\u202B\u202C\u202D\u202E\u2066\u2067\u2068\u2069\uFEFF\u064B\u064C\u064D\u064E\u064F\u0650\u0651\u0652\u0670\u0640' || ']', '', 'g') from c
$function$
;

CREATE OR REPLACE FUNCTION public.quizora_block_retake()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare allowed boolean;
begin
  select s.allow_retake into allowed from public.sessions s where s.id = new.session_id;
  if allowed is distinct from true then
    if exists (
      select 1 from public.attempts a
      where a.session_id = new.session_id
        and (a.device_id = new.device_id
             or lower(btrim(coalesce(a.trainee_name, ''))) = lower(btrim(coalesce(new.trainee_name, ''))))
    ) then
      raise exception 'الاختبار مغلق: إعادة الاختبار غير مسموحة لهذه الجلسة'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_add_directory_trainer(p_email text, p_name text, p_phone text, p_code text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_admin_create_user(p_email text, p_full_name text, p_role text, p_password text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_uid uuid := gen_random_uuid();
begin
  perform qz_require(array['admin']);
  if p_role not in ('admin','supervisor','trainer','data_entry','viewer') then
    raise exception 'الدور غير صحيح';
  end if;
  if exists (select 1 from auth.users where lower(email) = lower(p_email)) then
    raise exception 'البريد مستخدم بالفعل';
  end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
                          confirmation_token, recovery_token, email_change, email_change_token_new,
                          email_change_token_current, phone_change, phone_change_token, reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', lower(p_email),
          crypt(p_password, gen_salt('bf')), now(), now(), now(),
          '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', p_full_name),
          '', '', '', '', '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_uid, v_uid::text,
          jsonb_build_object('sub', v_uid::text, 'email', lower(p_email), 'email_verified', true),
          'email', now(), now(), now());
  insert into instructors (email, full_name, role, is_active, must_change_password)
  values (lower(p_email), p_full_name, p_role, true, true)
  on conflict (email) do update set full_name = excluded.full_name, role = excluded.role, is_active = true;
  perform qz_log('account_create', 'instructor', lower(p_email), jsonb_build_object('role', p_role));
  perform qz_inbox('account_create', 'إنشاء حساب جديد', lower(p_email) || ' — ' || p_role, '/admin.html', 'info');
  return 'ok';
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_admin_set_active(p_email text, p_active boolean)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
begin
  perform qz_require(array['admin']);
  update instructors set is_active = p_active where lower(email) = lower(p_email);
  if not found then raise exception 'الحساب غير موجود'; end if;
  update auth.users set banned_until = case when p_active then null else now() + interval '100 years' end
   where lower(email) = lower(p_email);
  perform qz_log(case when p_active then 'account_enable' else 'account_disable' end, 'instructor', lower(p_email), '{}'::jsonb);
  perform qz_inbox('account_' || case when p_active then 'enable' else 'disable' end,
                   case when p_active then 'تفعيل حساب' else 'إيقاف حساب' end, lower(p_email), '/admin.html',
                   case when p_active then 'info' else 'warn' end);
  return 'ok';
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_admin_set_role(p_email text, p_role text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform qz_require(array['admin']);
  if p_role not in ('admin','supervisor','trainer','data_entry','viewer') then
    raise exception 'الدور غير صحيح';
  end if;
  update instructors set role = p_role, is_admin = (p_role = 'admin') where lower(email) = lower(p_email);
  if not found then raise exception 'الحساب غير موجود'; end if;
  perform qz_log('account_role', 'instructor', lower(p_email), jsonb_build_object('role', p_role));
  return 'ok';
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_can_write_material(p_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.qz_role() in ('admin','supervisor','data_entry') or
    (public.qz_role()='trainer' and exists(select 1 from public.sessions s where s.trainer_id=auth.uid()
      and (p_name=s.group_id || '/s' || s.id::text || '.pdf' or p_name ~ ('^session-' || s.id::text || '-[A-Za-z0-9._-]+[.]pdf$'))));
$function$
;

CREATE OR REPLACE FUNCTION public.qz_clear_must_change()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update instructors set must_change_password = false
   where lower(email) = lower(coalesce(auth.jwt()->>'email',''));
$function$
;

CREATE OR REPLACE FUNCTION public.qz_code_check(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE r record;
BEGIN
  SELECT group_id, session_id INTO r FROM public.session_codes
   WHERE upper(btrim(code)) = upper(btrim(coalesce(p_code,''))) AND active AND revoked_at IS NULL
   LIMIT 1;
  IF r IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid');
  END IF;
  RETURN jsonb_build_object('ok', true, 'group_id', r.group_id, 'session_id', r.session_id);
END $function$
;

CREATE OR REPLACE FUNCTION public.qz_delete_attempt(p_id bigint)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform qz_require(array['admin','supervisor']);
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
  delete from public.attempts where id=p_id;
  if not found then raise exception 'المحاولة غير موجودة.'; end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_draft_finish(p_code text, p_session bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update public.attempt_drafts set submitted = true, updated_at = now()
    where upper(code) = upper(btrim(coalesce(p_code,''))) and session_id = p_session;
  return jsonb_build_object('ok', true);
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_draft_get(p_code text, p_session bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.attempt_drafts%rowtype;
begin
  select * into r from public.attempt_drafts
    where upper(code) = upper(btrim(coalesce(p_code,''))) and session_id = p_session limit 1;
  if not found then
    return jsonb_build_object('ok', true, 'exists', false);
  end if;
  return jsonb_build_object('ok', true, 'exists', true, 'answers', r.answers,
    'remaining_seconds', r.remaining_seconds, 'submitted', r.submitted, 'started_at', r.started_at);
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_draft_save(p_code text, p_session bigint, p_name text, p_index integer, p_answer jsonb, p_remaining integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_code text; r public.attempt_drafts%rowtype; v_answers jsonb;
begin
  select upper(btrim(code)) into v_code from public.session_codes
    where upper(btrim(code)) = upper(btrim(coalesce(p_code,''))) and active and revoked_at is null limit 1;
  if v_code is null then return jsonb_build_object('ok', false, 'reason', 'invalid code'); end if;
  insert into public.attempt_drafts(code, session_id, trainee_name, answers, remaining_seconds)
    values (v_code, p_session, nullif(btrim(coalesce(p_name,'')),''), '[]'::jsonb, p_remaining)
    on conflict (code, session_id) do update set updated_at = now(),
      trainee_name = coalesce(excluded.trainee_name, public.attempt_drafts.trainee_name),
      remaining_seconds = coalesce(p_remaining, public.attempt_drafts.remaining_seconds);
  select * into r from public.attempt_drafts where code = v_code and session_id = p_session;
  if r.submitted then return jsonb_build_object('ok', false, 'reason', 'submitted'); end if;
  v_answers := coalesce(r.answers, '[]'::jsonb);
  if p_index is not null and p_index >= 0 then
    while jsonb_array_length(v_answers) <= p_index loop
      v_answers := v_answers || 'null'::jsonb;
    end loop;
    v_answers := jsonb_set(v_answers, array[p_index::text], coalesce(p_answer, 'null'::jsonb), true);
  end if;
  update public.attempt_drafts set answers = v_answers, updated_at = now(),
    remaining_seconds = coalesce(p_remaining, remaining_seconds)
    where id = r.id;
  return jsonb_build_object('ok', true, 'count', jsonb_array_length(v_answers));
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_gen_code()
 RETURNS text
 LANGUAGE sql
AS $function$
  SELECT string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', (floor(random()*32)+1)::int, 1), '') FROM generate_series(1,6);
$function$
;

CREATE OR REPLACE FUNCTION public.qz_generate_codes(p_session_id bigint, p_count integer, p_name text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_group text; v_code text; v_id uuid; i int; v_rows jsonb := '[]'::jsonb; v_name text;
begin
  if not (public.qz_role() = any (array['admin','supervisor','data_entry'])
          or (public.qz_role() = 'trainer' and public.qz_owns_session(p_session_id))) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_count is null or p_count < 1 or p_count > 60 then raise exception 'bad count'; end if;
  select group_id into v_group from public.sessions where id = p_session_id;
  if v_group is null then raise exception 'unknown session'; end if;
  v_name := nullif(btrim(coalesce(p_name,'')),'');
  for i in 1..p_count loop
    loop
      v_code := public.qz_new_code();
      exit when not exists (select 1 from public.session_codes c where upper(c.code) = v_code);
    end loop;
    insert into public.session_codes(code, kind, session_id, group_id, active, trainee_name)
      values (v_code, 'session', p_session_id, v_group, true, v_name) returning id into v_id;
    v_rows := v_rows || jsonb_build_object('id', v_id, 'code', v_code, 'session_id', p_session_id,
      'group_id', v_group, 'trainee_name', v_name);
  end loop;
  return v_rows;
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_group_instructors(p_group text)
 RETURNS text
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select string_agg(nm, ' · ' order by first_day) from (
    select coalesce(i.full_name, btrim(s.instructor)) as nm, min(s.day_no) as first_day
    from sessions s
    left join instructor_alias a on a.alias = btrim(s.instructor)
    left join instructors i on i.id = a.instructor_id
    where s.group_id = p_group and coalesce(btrim(s.instructor),'') <> ''
    group by 1) t
$function$
;

CREATE OR REPLACE FUNCTION public.qz_group_stats(p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_sessions int; v_codes int; v_attempts int; v_arch timestamptz; v_found boolean;
begin
  if not public.is_instructor() then raise exception 'الحساب ليس حساب مدرب' using errcode = '42501'; end if;
  select g.archived_at into v_arch from public.groups g where g.id = p_id;
  v_found := found;
  if not v_found then raise exception 'مجموعة غير معروفة: %', p_id; end if;
  select count(*) into v_sessions from public.sessions s where s.group_id = p_id;
  select count(*) into v_codes from public.session_codes c where c.group_id = p_id;
  select count(*) into v_attempts from public.attempts a where a.group_id = p_id;
  return jsonb_build_object('group_id', p_id, 'sessions', v_sessions, 'codes', v_codes, 'attempts', v_attempts, 'archived', v_arch is not null);
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_guard_session_trainer()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if tg_op='INSERT' then
    if new.trainer_id is null then return new; end if;
  elsif new.trainer_id is not distinct from old.trainer_id then
    return new;
  end if;
  if current_user in ('postgres','supabase_admin') then return new; end if;
  raise insufficient_privilege using message='لا يمكن تعديل ربط المدرب مباشرة.';
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_inbox(p_kind text, p_title text, p_body text DEFAULT NULL::text, p_link text DEFAULT NULL::text, p_severity text DEFAULT 'info'::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into admin_inbox(kind, title, body, link, severity) values (p_kind, p_title, p_body, p_link, p_severity);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select qz_role() = 'admin';
$function$
;

CREATE OR REPLACE FUNCTION public.qz_log(p_action text, p_entity text DEFAULT NULL::text, p_entity_id text DEFAULT NULL::text, p_details jsonb DEFAULT NULL::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_mail text; v_role text;
begin
  v_mail := coalesce(auth.jwt()->>'email', 'anon');
  v_role := case when qz_is_admin() then 'admin' when auth.jwt()->>'email' is not null then 'trainer' else 'anon' end;
  insert into audit_log(actor, actor_role, action, entity, entity_id, details)
  values (v_mail, v_role, p_action, p_entity, p_entity_id, p_details);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_new_code()
 RETURNS text
 LANGUAGE sql
AS $function$
  select string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', (floor(random()*32))::int + 1, 1), '') from generate_series(1,6);
$function$
;

CREATE OR REPLACE FUNCTION public.qz_owns_group(p_group text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists(select 1 from public.sessions s where s.group_id=p_group and s.trainer_id=auth.uid());
$function$
;

CREATE OR REPLACE FUNCTION public.qz_owns_session(p_session_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists(select 1 from public.sessions s where s.id=p_session_id and s.trainer_id=auth.uid());
$function$
;

CREATE OR REPLACE FUNCTION public.qz_redeem_code(p_code text, p_name text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v public.session_codes%rowtype; v_dev uuid; v_given text;
begin
  v_given := nullif(btrim(regexp_replace(coalesce(p_name,''),'\s+',' ','g')),'');
  begin v_dev := nullif(public.device_header(),'')::uuid; exception when others then v_dev := null; end;
  select * into v from public.session_codes
    where upper(btrim(code)) = upper(btrim(coalesce(p_code,''))) and revoked_at is null limit 1;
  if not found then
    insert into public.code_attempts(entered_code, result) values (left(coalesce(p_code,''),20),'invalid');
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  if not v.active then
    insert into public.code_attempts(entered_code, code_group, result) values (v.code, v.group_id, 'inactive');
    return jsonb_build_object('ok', false, 'reason', 'inactive');
  end if;
  if v_given is null or length(v_given) < 2 then
    return jsonb_build_object('ok', false, 'reason', 'name required');
  end if;
  if nullif(btrim(coalesce(v.trainee_name,'')),'') is null then
    update public.session_codes set trainee_name = v_given
      where id = v.id and nullif(btrim(coalesce(trainee_name,'')),'') is null;
    select * into v from public.session_codes where id = v.id;
  end if;
  if lower(btrim(coalesce(v.trainee_name,''))) <> lower(v_given) then
    insert into public.code_attempts(entered_code, code_group, trainee_name, result)
      values (v.code, v.group_id, v_given, 'name_mismatch');
    return jsonb_build_object('ok', false, 'reason', 'name mismatch', 'trainee_name', v.trainee_name);
  end if;
  insert into public.code_entries(code_id, session_id, device_id, name)
    values (v.id, v.session_id, v_dev, v.trainee_name);
  if v_dev is not null then
    insert into public.session_grants(device_id, session_id, code_id, name)
      values (v_dev, v.session_id, v.id, v.trainee_name)
      on conflict (device_id, session_id) do nothing;
  end if;
  insert into public.code_attempts(entered_code, code_group, trainee_name, result)
    values (v.code, v.group_id, v.trainee_name, 'ok');
  return jsonb_build_object('ok', true, 'code', v.code, 'group_id', v.group_id,
    'session_id', v.session_id, 'trainee_name', v.trainee_name);
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_require(p_roles text[])
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not (qz_role() = any(p_roles)) then
    raise exception 'غير مصرح بهذا الإجراء';
  end if;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_require_role(VARIADIC p_roles text[])
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v text;
begin
  v := public.qz_role();
  if not (v = any(p_roles)) then
    raise exception 'هذا الإجراء غير مسموح لهذا الحساب' using errcode = '42501';
  end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.qz_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select i.role from instructors i
                   where lower(i.email) = lower(coalesce(auth.jwt()->>'email',''))
                     and coalesce(i.is_active, true)), 'anon');
$function$
;

CREATE OR REPLACE FUNCTION public.qz_set_temp_password(p_email text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_pw text := ''; v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  if not qz_is_admin() then raise exception 'غير مصرح'; end if;
  for i in 1..8 loop
    v_pw := v_pw || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
  end loop;
  update auth.users set encrypted_password = crypt(v_pw, gen_salt('bf')), updated_at = now()
   where lower(email) = lower(p_email);
  if not found then raise exception 'المدرب غير موجود'; end if;
  update instructors set must_change_password = true where lower(email) = lower(p_email);
  update password_requests set status = 'handled', handled_by = coalesce(auth.jwt()->>'email',''), handled_at = now()
   where status = 'open' and lower(user_ref) = lower(p_email);
  perform qz_log('password_reset_by_admin', 'instructor', p_email, jsonb_build_object('by', coalesce(auth.jwt()->>'email','')));
  perform qz_inbox('password_reset', 'تعيين كلمة مرور مؤقتة', p_email, '/admin.html', 'warn');
  return v_pw;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_staff_scope()
 RETURNS TABLE(staff_role text, session_ids bigint[])
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.qz_role(), coalesce((select array_agg(s.id order by s.id) from public.sessions s where s.trainer_id=auth.uid()), array[]::bigint[]);
$function$
;

CREATE OR REPLACE FUNCTION public.qz_trainer_names()
 RETURNS TABLE(alias text, full_name text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select a.alias, a.full_name from public.instructor_alias a where a.alias is not null and a.full_name is not null
  union
  select i.full_name, i.full_name from public.instructors i where i.full_name is not null
$function$
;

CREATE OR REPLACE FUNCTION public.qz_views(p_page text)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'total', (SELECT count(DISTINCT device_id) FROM public.page_views),
    'page',  (SELECT count(DISTINCT device_id) FROM public.page_views WHERE page = p_page),
    'today', (SELECT count(DISTINCT device_id) FROM public.page_views WHERE page = p_page AND day = (now() AT TIME ZONE 'UTC')::date)
  );
$function$
;

CREATE OR REPLACE FUNCTION public.redeem_session_code(p_code text, p_name text, p_title text DEFAULT NULL::text, p_dept text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_code public.session_codes%rowtype;
  v_dev  uuid;
begin
  begin
    v_dev := nullif(public.device_header(), '')::uuid;
  exception when others then
    v_dev := null;
  end;
  if v_dev is null then
    raise exception 'no device';
  end if;

  select * into v_code
  from public.session_codes
  where upper(code) = upper(trim(p_code)) and revoked_at is null
  limit 1;
  if not found then
    raise exception 'bad code';
  end if;
  if not v_code.active then
    raise exception 'inactive code';
  end if;
  if v_code.kind = 'personal' then
    if p_name is null or btrim(p_name) = '' or btrim(p_name) <> btrim(coalesce(v_code.trainee_name, '')) then
      raise exception 'name mismatch';
    end if;
  end if;

  insert into public.code_entries (code_id, session_id, device_id, name, job_title, department)
  values (v_code.id, v_code.session_id, v_dev,
          nullif(btrim(coalesce(p_name, '')), ''),
          nullif(btrim(coalesce(p_title, '')), ''),
          nullif(btrim(coalesce(p_dept, '')), ''));

  insert into public.session_grants (device_id, session_id, code_id, name, job_title, department)
  values (v_dev, v_code.session_id, v_code.id,
          nullif(btrim(coalesce(p_name, '')), ''),
          nullif(btrim(coalesce(p_title, '')), ''),
          nullif(btrim(coalesce(p_dept, '')), ''))
  on conflict (device_id, session_id) do nothing;

  return v_code.session_id;
end $function$
;

CREATE OR REPLACE FUNCTION public.session_attempts(p_id bigint)
 RETURNS integer
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int from attempts a where a.session_id = p_id
$function$
;

CREATE OR REPLACE FUNCTION public.session_is_open(s sessions)
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$
  select coalesce(s.open_override, (now() at time zone 'Africa/Cairo')::date >= s.session_date);
$function$
;

CREATE OR REPLACE FUNCTION public.set_session_code_active(p_code_id uuid, p_active boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.is_instructor() then
    raise exception 'not instructor' using errcode = '42501';
  end if;
  update public.session_codes set active = p_active where id = p_code_id;
  return found;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_session_material(p_session_id bigint, p_url text, p_page integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
;

CREATE OR REPLACE FUNCTION public.trg_attempt_delete()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into audit_log(actor, actor_role, action, entity, entity_id, details)
  values (coalesce(auth.jwt()->>'email','anon'),
          case when qz_is_admin() then 'admin' when auth.jwt()->>'email' is not null then 'trainer' else 'anon' end,
          'attempt_delete', 'attempt', old.id::text, jsonb_build_object('trainee', old.trainee_name));
  insert into admin_inbox(kind, title, body, link, severity)
  values ('attempt_delete', 'حذف محاولة متدرب', coalesce(old.trainee_name,'') || ' — ' || coalesce(old.group_id,''), '/dashboard.html', 'warn');
  return old;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.trg_code_attempt()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(new.result,'') <> 'ok' then
    insert into audit_log(actor, actor_role, action, entity, entity_id, details)
    values (coalesce(new.trainee_name,'anon'), 'anon', 'code_invalid', 'code', coalesce(new.entered_code,''),
            jsonb_build_object('from_group', new.from_group, 'result', new.result));
    insert into admin_inbox(kind, title, body, link, severity)
    values ('code_invalid', 'محاولة دخول بكود غير صحيح', coalesce(new.trainee_name,'') || ' — ' || coalesce(new.entered_code,''), '/dashboard.html', 'warn');
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.trg_code_generate()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into audit_log(actor, actor_role, action, entity, entity_id, details)
  values (coalesce(auth.jwt()->>'email','anon'),
          case when qz_is_admin() then 'admin' when auth.jwt()->>'email' is not null then 'trainer' else 'anon' end,
          'code_generate', 'code', new.id::text,
          jsonb_build_object('session_id', new.session_id, 'group_id', new.group_id));
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.trg_group_create()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into audit_log(actor, actor_role, action, entity, entity_id, details)
  values (coalesce(auth.jwt()->>'email','anon'),
          case when qz_is_admin() then 'admin' when auth.jwt()->>'email' is not null then 'trainer' else 'anon' end,
          'group_create', 'group', new.id, jsonb_build_object('name', new.name));
  insert into admin_inbox(kind, title, body, link, severity)
  values ('group_create', 'مجموعة جديدة', new.id || ' — ' || coalesce(new.name,''), '/admin.html', 'info');
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.trg_password_request()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into audit_log(actor, actor_role, action, entity, entity_id, details)
  values (new.user_ref, 'anon', 'password_request', 'password_request', new.id::text, jsonb_build_object('status', new.status));
  insert into admin_inbox(kind, title, body, link, severity)
  values ('password_request', 'طلب استعادة كلمة مرور', 'المستخدم: ' || new.user_ref, '/admin.html', 'warn');
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.trg_session_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_changed jsonb;
begin
  select jsonb_object_agg(o.key, jsonb_build_object('old', o.value, 'new', n.value)) into v_changed
  from jsonb_each(to_jsonb(old)) o
  join jsonb_each(to_jsonb(new)) n on n.key = o.key
  where o.value is distinct from n.value;
  insert into audit_log(actor, actor_role, action, entity, entity_id, details)
  values (coalesce(auth.jwt()->>'email','anon'),
          case when qz_is_admin() then 'admin' when auth.jwt()->>'email' is not null then 'trainer' else 'anon' end,
          'session_update', 'session', new.id::text, coalesce(v_changed, '{}'::jsonb));
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_session(p_session_id bigint, p_subject text DEFAULT NULL::text, p_instructor text DEFAULT NULL::text, p_date date DEFAULT NULL::date, p_minutes integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_old public.sessions;
  v_new public.sessions;
  v_subject text := nullif(btrim(coalesce(p_subject, '')), '');
  v_instructor text := nullif(btrim(coalesce(p_instructor, '')), '');
  v_weekday text;
begin
  if not public.is_instructor() then
    raise exception 'الحساب ليس حساب مدرب' using errcode = '42501';
  end if;

  select * into v_old from public.sessions where id = p_session_id for update;
  if not found then
    raise exception 'جلسة غير موجودة: %', p_session_id;
  end if;

  if v_subject is not null and not exists (select 1 from public.subjects where id = v_subject) then
    raise exception 'مادة غير معروفة: %', v_subject;
  end if;
  if p_instructor is not null and v_instructor is null then
    raise exception 'اسم المدرب مطلوب';
  end if;
  if p_minutes is not null and (p_minutes < 15 or p_minutes > 300) then
    raise exception 'المدة خارج الحد: من 15 إلى 300 دقيقة';
  end if;

  if p_date is not null then
    v_weekday := (array['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'])[extract(dow from p_date)::int + 1];
  end if;

  update public.sessions s
     set subject_id   = coalesce(v_subject, s.subject_id),
         instructor   = coalesce(v_instructor, s.instructor),
         session_date = coalesce(p_date, s.session_date),
         weekday      = coalesce(v_weekday, s.weekday),
         end_time     = case when p_minutes is null then s.end_time
                             else (s.start_time + make_interval(mins => p_minutes))::time end
   where s.id = p_session_id
  returning * into v_new;

  insert into public.session_audit (session_id, group_id, changed_by, old_row, new_row)
  values (v_old.id, v_old.group_id, coalesce(auth.jwt() ->> 'email', ''),
          to_jsonb(v_old), to_jsonb(v_new));

  return jsonb_build_object('session', to_jsonb(v_new), 'old', to_jsonb(v_old));
end $function$;
