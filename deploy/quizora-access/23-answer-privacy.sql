-- 23 — حجب أعمدة الإجابة عن الزائر (التصحيح في القاعدة، والدرجة بس هي اللي ترجع)
--
-- المشكلة: جدول questions كان ممنوح لـ anon بكل أعمدته، فكان answer_index/answer_json
-- بينزلوا مع قائمة الأسئلة في المتصفح، وأي حد يفتح تبويب الشبكة يقرا الإجابة الصحيحة.
--
-- الحل:
--   1) anon يقرا أعمدة السؤال بدون أعمدة الإجابة (منح على مستوى العمود).
--   2) الإجابة الصحيحة تُطلب لسؤال واحد عند «كشف الإجابة» فقط عبر دالة qz_reveal_answer.
--   3) التصحيح مكانه مش متغير: trigger attempts_before_insert بيحسب score/total في القاعدة
--      من answers اللي بترسل، فأي درجة جاية من المتصفح مش مؤثرة.
--
-- الترتيب مهم: شغّل الملف بعد نشر الواجهة الجديدة (اللي مش بتطلب أعمدة الإجابة)،
-- وإلا الواجهة القديمة هتقع في 42501 على الأعمدة المحجوبة.

begin;

revoke select on public.questions from anon;

grant select (id, session_id, "position", body, choices_json, qtype, page_label, note, accepted)
  on public.questions to anon;

create or replace function public.qz_reveal_answer(p_question_id bigint)
returns jsonb
language sql
security definer
set search_path to 'public'
as $function$
  select jsonb_build_object(
           'answer_index', q.answer_index,
           'answer_json',  q.answer_json
         )
    from public.questions q
   where q.id = p_question_id;
$function$;

revoke all on function public.qz_reveal_answer(bigint) from public;
grant execute on function public.qz_reveal_answer(bigint) to anon, authenticated;

commit;

-- التحقق بعد التنفيذ:
--   select has_column_privilege('anon','public.questions','answer_index','select');  -- false
--   select has_column_privilege('anon','public.questions','body','select');          -- true
--   select public.qz_reveal_answer((select id from public.questions limit 1));       -- يرجع الإجابة
