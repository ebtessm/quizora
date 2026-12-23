-- مواهب — حالة المتدرب مربوطة بالكود (٢٤ ديسمبر ٢٠٢٦)
-- الهدف: المتدرب يشوف درجته وسجل محاولاته على أي جهاز، ومتدرب تاني على نفس
-- الجهاز ما يشوفش محاولات غيره.
--
-- كل الإضافات هنا آمنة: لا تحذف ولا تعدّل أي صف قديم.
--   ١) عمود code اختياري في material_marks (علامة «المادة مقروءة» تبقى بالكود).
--   ٢) دالة qz_trainee_history(code) ترجع محاولات صاحب الكود وعلامات مواده.
--      المحاولات تتطابق بالاسم المقفول على الكود + المجموعة (جدول attempts
--      مافيهوش عمود كود)، والعلامات بالكود أو بجهاز نفس المتدرب للصفوف القديمة.
--   ٣) السماح للزائر (anon) باستدعاء الدالة فقط — لا قراءة مباشرة للجداول.
--
-- تشغيل مرة واحدة على قاعدة المشروع: pzpzzjijbkvovwxrjiye

alter table public.material_marks add column if not exists code text;

create index if not exists material_marks_code_idx on public.material_marks (code);

create or replace function public.qz_trainee_history(p_code text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v public.session_codes%rowtype;
  v_att jsonb;
  v_marks jsonb;
  v_dev text;
begin
  select * into v from public.session_codes
   where upper(btrim(code)) = upper(btrim(coalesce(p_code, '')))
     and revoked_at is null
   limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;

  begin
    v_dev := nullif(public.device_header(), '');
  exception when others then
    v_dev := null;
  end;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', a.id,
           'session_id', a.session_id,
           'score', a.score,
           'total', a.total,
           'duration_seconds', a.duration_seconds,
           'submitted_at', a.submitted_at,
           'timed_out', a.timed_out) order by a.submitted_at), '[]'::jsonb)
    into v_att
    from public.attempts a
   where a.group_id = v.group_id
     and lower(btrim(a.trainee_name)) = lower(btrim(coalesce(v.trainee_name, '')));

  select coalesce(jsonb_agg(jsonb_build_object(
           'session_id', m.session_id,
           'marked_at', m.marked_at) order by m.marked_at), '[]'::jsonb)
    into v_marks
    from public.material_marks m
   where upper(btrim(coalesce(m.code, ''))) = upper(btrim(v.code))
      or (m.code is null and v_dev is not null and m.device_id::text = v_dev);

  return jsonb_build_object(
    'ok', true,
    'code', v.code,
    'group_id', v.group_id,
    'trainee_name', v.trainee_name,
    'attempts', v_att,
    'marks', v_marks);
end
$function$;

grant execute on function public.qz_trainee_history(text) to anon, authenticated;

-- إعادة الاختبار: تصفير مسودة محاولة سابقة مسلَّمة لنفس الكود والجلسة،
-- حتى تُحفظ إجابات المحاولة الجديدة سؤالًا بسؤال.
create or replace function public.qz_draft_reset(p_code text, p_session bigint)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  delete from public.attempt_drafts
   where upper(btrim(code)) = upper(btrim(coalesce(p_code, '')))
     and session_id = p_session;
  return jsonb_build_object('ok', true);
end
$function$;

grant execute on function public.qz_draft_reset(text, bigint) to anon, authenticated;
