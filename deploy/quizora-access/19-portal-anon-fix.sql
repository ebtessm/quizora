-- 19 — إصلاح بوابة المتدرب للزائر غير المسجّل
-- (أ) سياسات كانت مكتوبة لـ public وبتنادي دوال مش متاحة لـ anon، فالقراءة بترجع 401
-- (ب) دالة تسجيل الزيارة بدل الإدخال المباشر اللي بيرجع 409 عند التكرار

alter policy qz_attempts_staff_read on public.attempts to authenticated;
alter policy ans_select_instructor on public.answers to authenticated;

create or replace function public.qz_visit(p_page text, p_device text)
returns void
language sql
security definer
set search_path to public
as $$
  insert into public.page_views (page, device_id, day)
  values (left(coalesce(nullif(p_page, ''), 'index'), 60),
          left(coalesce(nullif(p_device, ''), 'anon'), 80),
          (now() at time zone 'UTC')::date)
  on conflict (page, device_id, day) do update set day = excluded.day;
$$;

grant execute on function public.qz_visit(text, text) to anon, authenticated;
