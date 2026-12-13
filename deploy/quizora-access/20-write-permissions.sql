-- 20 — سدّ ثغرة الكتابة: سياسات كانت بتسمح لأي حساب مسجّل (حتى المشاهد) يعدّل بنك الأسئلة
-- الاختبار أثبت إن حساب viewer@quizora.app قدر يعدّل نص سؤال عبر الـ API مباشرة رغم إن الزر مخفي في الواجهة.

drop policy if exists questions_insert_instructor on public.questions;
drop policy if exists questions_update_instructor on public.questions;

create policy qz_questions_insert on public.questions as permissive for insert to authenticated
  with check (qz_role() = any (array['admin'::text, 'supervisor'::text, 'data_entry'::text]));

create policy qz_questions_update on public.questions as permissive for update to authenticated
  using (qz_role() = any (array['admin'::text, 'supervisor'::text, 'data_entry'::text]))
  with check (qz_role() = any (array['admin'::text, 'supervisor'::text, 'data_entry'::text]));

drop policy if exists audit_insert_instructor on public.session_audit;

create policy qz_audit_insert on public.session_audit as permissive for insert to authenticated
  with check (qz_role() = any (array['admin'::text, 'supervisor'::text, 'data_entry'::text, 'trainer'::text]));
