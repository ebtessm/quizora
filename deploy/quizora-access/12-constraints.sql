-- Quizora rebuild pack, step 3 of 8: primary keys, foreign keys, unique and check constraints.
-- Run after 11-tables.sql.

alter table admin_inbox add constraint admin_inbox_pkey PRIMARY KEY (id);
alter table answers add constraint answers_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES attempts(id) ON DELETE CASCADE;
alter table answers add constraint answers_pkey PRIMARY KEY (id);
alter table answers add constraint answers_question_id_fkey FOREIGN KEY (question_id) REFERENCES questions(id);
alter table attempt_drafts add constraint attempt_drafts_code_session_id_key UNIQUE (code, session_id);
alter table attempt_drafts add constraint attempt_drafts_pkey PRIMARY KEY (id);
alter table attempts add constraint attempts_answers_is_array CHECK ((jsonb_typeof(answers) = 'array'::text));
alter table attempts add constraint attempts_answers_len CHECK (((jsonb_array_length(answers) >= 0) AND (jsonb_array_length(answers) <= 50)));
alter table attempts add constraint attempts_group_id_fkey FOREIGN KEY (group_id) REFERENCES groups(id);
alter table attempts add constraint attempts_pkey PRIMARY KEY (id);
alter table attempts add constraint attempts_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id);
alter table attempts add constraint attempts_trainee_name_check CHECK (((length(btrim(trainee_name)) >= 2) AND (length(btrim(trainee_name)) <= 80)));
alter table audit_log add constraint audit_log_pkey PRIMARY KEY (id);
alter table code_attempts add constraint code_attempts_pkey PRIMARY KEY (id);
alter table code_entries add constraint code_entries_code_id_fkey FOREIGN KEY (code_id) REFERENCES session_codes(id);
alter table code_entries add constraint code_entries_pkey PRIMARY KEY (id);
alter table code_entries add constraint code_entries_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id);
alter table groups add constraint groups_pkey PRIMARY KEY (id);
alter table instructor_alias add constraint instructor_alias_pkey PRIMARY KEY (alias);
alter table instructor_subjects add constraint instructor_subjects_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES subjects(id);
alter table instructor_subjects add constraint pk_instructor_subjects PRIMARY KEY (instructor_email, subject_id);
alter table instructors add constraint instructors_pkey PRIMARY KEY (email);
alter table material_marks add constraint material_marks_pkey PRIMARY KEY (device_id, session_id);
alter table material_marks add constraint material_marks_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;
alter table page_views add constraint page_views_pkey PRIMARY KEY (id);
alter table page_views add constraint uq_page_views UNIQUE (page, device_id, day);
alter table password_requests add constraint password_requests_pkey PRIMARY KEY (id);
alter table questions add constraint questions_answer_index_chk CHECK (((answer_index IS NULL) OR ((qtype = ANY (ARRAY['single'::text, 'tf'::text])) AND ((answer_index >= 0) AND (answer_index <= 6)))));
alter table questions add constraint questions_answer_required_chk CHECK (COALESCE(
CASE qtype
    WHEN 'single'::text THEN ((jsonb_typeof(answer_json) = 'number'::text) OR (answer_index IS NOT NULL))
    WHEN 'tf'::text THEN ((jsonb_typeof(answer_json) = 'number'::text) OR (answer_index IS NOT NULL))
    WHEN 'fill'::text THEN ((jsonb_typeof(answer_json) = 'string'::text) AND ((answer_json #>> '{}'::text[]) <> ''::text))
    WHEN 'multi'::text THEN
    CASE
        WHEN (jsonb_typeof(answer_json) = 'array'::text) THEN (jsonb_array_length(answer_json) > 0)
        ELSE false
    END
    WHEN 'order'::text THEN
    CASE
        WHEN (jsonb_typeof(answer_json) = 'array'::text) THEN (jsonb_array_length(answer_json) > 0)
        ELSE false
    END
    ELSE true
END, false));
alter table questions add constraint questions_pkey PRIMARY KEY (id);
alter table questions add constraint questions_qtype_chk CHECK ((qtype = ANY (ARRAY['single'::text, 'tf'::text, 'fill'::text, 'order'::text, 'multi'::text, 'drag'::text])));
alter table questions add constraint questions_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;
alter table qz_dump add constraint qz_dump_pkey PRIMARY KEY (seq);
alter table session_attendance add constraint ck_session_attendance_status CHECK ((status = ANY (ARRAY['present'::text, 'excused'::text, 'absent'::text])));
alter table session_attendance add constraint pk_session_attendance PRIMARY KEY (session_id, code);
alter table session_attendance add constraint session_attendance_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;
alter table session_audit add constraint session_audit_pkey PRIMARY KEY (id);
alter table session_codes add constraint session_codes_code_key UNIQUE (code);
alter table session_codes add constraint session_codes_kind_check CHECK ((kind = ANY (ARRAY['seat'::text, 'session'::text, 'personal'::text])));
alter table session_codes add constraint session_codes_pkey PRIMARY KEY (id);
alter table session_codes add constraint session_codes_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id);
alter table session_grants add constraint session_grants_code_id_fkey FOREIGN KEY (code_id) REFERENCES session_codes(id);
alter table session_grants add constraint session_grants_pkey PRIMARY KEY (device_id, session_id);
alter table session_grants add constraint session_grants_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id);
alter table sessions add constraint sessions_group_id_day_no_key UNIQUE (group_id, day_no);
alter table sessions add constraint sessions_group_id_fkey FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE;
alter table sessions add constraint sessions_pkey PRIMARY KEY (id);
alter table sessions add constraint sessions_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES subjects(id);
alter table sessions add constraint sessions_trainer_id_fkey FOREIGN KEY (trainer_id) REFERENCES auth.users(id);
alter table settings add constraint settings_id_check CHECK ((id = 1));
alter table settings add constraint settings_pkey PRIMARY KEY (id);
alter table subjects add constraint subjects_pkey PRIMARY KEY (id);
alter table trainee_leaves add constraint ck_trainee_leaves_dates CHECK ((to_date >= from_date));
alter table trainee_leaves add constraint trainee_leaves_pkey PRIMARY KEY (id);
