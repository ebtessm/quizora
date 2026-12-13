-- Talents rebuild pack, step 2 of 8: tables.
-- Column types, defaults and NOT NULL as they are in production today.

create table if not exists public.admin_inbox (id bigint not null default nextval('admin_inbox_id_seq'::regclass), at timestamp with time zone not null default now(), kind text not null, title text not null, body text, link text, severity text not null default 'info'::text, read_at timestamp with time zone);

create table if not exists public.answers (id bigint not null default nextval('answers_id_seq'::regclass), attempt_id uuid not null, question_id bigint not null, chosen_index integer, is_correct boolean not null default false, chosen_json jsonb);

create table if not exists public.attempt_drafts (id bigint not null default nextval('attempt_drafts_id_seq'::regclass), code text not null, session_id bigint not null, trainee_name text, answers jsonb not null default '[]'::jsonb, remaining_seconds integer, submitted boolean not null default false, started_at timestamp with time zone not null default now(), updated_at timestamp with time zone not null default now());

create table if not exists public.attempts (id uuid not null default gen_random_uuid(), group_id text not null, session_id bigint not null, trainee_name text not null, device_id uuid not null, score integer not null default 0, total integer not null default 0, duration_seconds integer not null default 0, answers jsonb not null default '[]'::jsonb, timed_out boolean not null default false, started_at timestamp with time zone, submitted_at timestamp with time zone not null default now(), created_at timestamp with time zone not null default now());

create table if not exists public.audit_log (id bigint not null default nextval('audit_log_id_seq'::regclass), at timestamp with time zone not null default now(), actor text, actor_role text, action text not null, entity text, entity_id text, details jsonb);

create table if not exists public.code_attempts (id bigint not null, created_at timestamp with time zone not null default now(), trainee_name text, entered_code text, from_group text, code_group text, result text);

create table if not exists public.code_entries (id bigint not null default nextval('code_entries_id_seq'::regclass), code_id uuid not null, session_id bigint not null, device_id uuid, name text, job_title text, department text, entered_at timestamp with time zone not null default now());

create table if not exists public.groups (id text not null, name text not null, sort_order integer not null default 0, start_time time without time zone, duration_minutes integer not null default 45, created_at timestamp with time zone not null default now(), start_date date, archived_at timestamp with time zone);

create table if not exists public.instructor_alias (alias text not null, full_name text not null, instructor_id bigint);

create table if not exists public.instructor_subjects (instructor_email text not null, subject_id text not null);

create table if not exists public.instructors (email text not null, full_name text, added_at timestamp with time zone not null default now(), id bigint not null, code text, phone text, is_active boolean not null default true, is_admin boolean not null default false, must_change_password boolean not null default false, role text not null default 'trainer'::text);

create table if not exists public.material_marks (device_id uuid not null, session_id bigint not null, marked_at timestamp with time zone not null default now());

create table if not exists public.page_views (id bigint not null, page text not null, device_id text not null, day date not null default ((now() AT TIME ZONE 'UTC'::text))::date, created_at timestamp with time zone not null default now());

create table if not exists public.password_requests (id bigint not null default nextval('password_requests_id_seq'::regclass), user_ref text not null, requested_at timestamp with time zone not null default now(), status text not null default 'open'::text, handled_by text, handled_at timestamp with time zone, note text);

create table if not exists public.questions (id bigint not null default nextval('questions_id_seq'::regclass), session_id bigint not null, "position" integer not null, body text not null, choices_json jsonb not null, answer_index integer, page_label text, note text, qtype text not null default 'single'::text, answer_json jsonb, accepted jsonb not null default '[]'::jsonb);

create table if not exists public.session_attendance (session_id bigint not null, code text not null, trainee_name text, status text not null, note text, recorded_at timestamp with time zone not null default now(), recorded_by text);

create table if not exists public.session_audit (id bigint not null default nextval('session_audit_id_seq'::regclass), session_id bigint not null, group_id text, changed_at timestamp with time zone not null default now(), changed_by text not null default COALESCE((auth.jwt() ->> 'email'::text), ''::text), old_row jsonb not null, new_row jsonb not null, changes text);

create table if not exists public.session_codes (id uuid not null default gen_random_uuid(), code text not null, kind text not null default 'seat'::text, session_id bigint not null, group_id text not null, trainee_name text, active boolean not null default true, created_at timestamp with time zone not null default now(), revoked_at timestamp with time zone);

create table if not exists public.session_grants (device_id uuid not null, session_id bigint not null, code_id uuid, name text, job_title text, department text, granted_at timestamp with time zone not null default now());

create table if not exists public.sessions (id bigint not null default nextval('sessions_id_seq'::regclass), group_id text not null, day_no integer not null, session_date date not null, weekday text, start_time time without time zone not null, end_time time without time zone not null, subject_id text not null, instructor text not null, title text not null, summary text, topics_json jsonb not null default '[]'::jsonb, page_from integer, page_to integer, pdf_path text, pdf_page integer, material_available boolean not null default true, has_test boolean not null default true, test_minutes integer not null default 10, timer_enabled boolean not null default true, open_override boolean, allow_retake boolean not null default true, phase text default 'session'::text, pre_test_minutes integer, post_test_minutes integer, material_file text, material_name text, material_size bigint, trainer_id uuid);

create table if not exists public.settings (id integer not null default 1, timer_enabled boolean not null default true, portal_note text);

create table if not exists public.subjects (id text not null, name text not null, short_name text, book_title text, book_pages integer not null default 0, color1 text, color2 text);

create table if not exists public.trainee_leaves (id bigint not null, group_id text not null, trainee_name text, code text, from_date date not null, to_date date not null, kind text, note text, created_by text, created_at timestamp with time zone not null default now());
