-- Quizora rebuild pack, step 1 of 8: sequences.
-- Run as the database owner on an empty public schema.

create sequence if not exists public.admin_inbox_id_seq;
create sequence if not exists public.answers_id_seq;
create sequence if not exists public.attempt_drafts_id_seq;
create sequence if not exists public.audit_log_id_seq;
create sequence if not exists public.code_attempts_id_seq;
create sequence if not exists public.code_entries_id_seq;
create sequence if not exists public.instructors_id_seq;
create sequence if not exists public.page_views_id_seq;
create sequence if not exists public.password_requests_id_seq;
create sequence if not exists public.questions_id_seq;
create sequence if not exists public.session_audit_id_seq;
create sequence if not exists public.sessions_id_seq;
create sequence if not exists public.trainee_leaves_id_seq;
