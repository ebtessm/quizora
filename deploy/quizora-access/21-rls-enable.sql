-- 21 — تشغيل حماية الصفوف (RLS) على الجداول اللي كانت مفتوحة
-- كانت مفتوحة يعني أي حساب مسجّل (حتى المشاهد) أو الزائر يقدر يقرأ أو يكتب فيها عبر الـ API مباشرة.
-- كل الكتابة على الجداول دي بتحصل داخل دوال SECURITY DEFINER، فالسياسات هنا للقراءة بس.

alter table public.answers          enable row level security;
alter table public.attempt_drafts   enable row level security;
alter table public.audit_log        enable row level security;
alter table public.code_entries     enable row level security;
alter table public.groups           enable row level security;
alter table public.settings         enable row level security;
alter table public.instructor_alias enable row level security;
alter table public.session_grants   enable row level security;

-- دليل أسماء المدربين: قراءة لفريق العمل بس
drop policy if exists qz_alias_read on public.instructor_alias;
create policy qz_alias_read on public.instructor_alias for select to authenticated
  using (qz_role() = any (array['admin'::text, 'supervisor'::text, 'trainer'::text, 'data_entry'::text, 'viewer'::text]));

-- الإعدادات: قراءة عامة، والكتابة للأدمن
drop policy if exists qz_settings_admin_write on public.settings;
create policy qz_settings_admin_write on public.settings for update to authenticated
  using (qz_role() = 'admin'::text) with check (qz_role() = 'admin'::text);

-- المجموعات: قراءة عامة، والكتابة داخل دوال محمية (create_group / delete_group_guarded)
-- الأسئلة والإجابات: الإجابة الصحيحة ممنوعة على الزائر تمامًا (السياسة الموجودة لـ authenticated فقط)

-- دوال مساعدة تحتاجها السياسات: نتأكد إنها متاحة للدور المناسب
do $$ begin
  grant execute on function public.qz_role() to anon, authenticated;
exception when undefined_function or insufficient_privilege then null; end $$;

do $$ begin
  grant execute on function public.device_header() to anon, authenticated;
exception when undefined_function or insufficient_privilege then null; end $$;

do $$ begin
  grant execute on function public.is_instructor() to authenticated;
exception when undefined_function or insufficient_privilege then null; end $$;
