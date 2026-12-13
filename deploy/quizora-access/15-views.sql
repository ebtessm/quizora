-- Quizora rebuild pack, step 6 of 8: views (attendance_view feeds the attendance table and export).
-- Run after 14-functions.sql.

create or replace view public.attendance_view as  SELECT c.id AS code_id,
    c.code,
    c.active,
    c.session_id,
    c.group_id,
    s.day_no,
    s.session_date,
    s.subject_id,
    s.instructor,
    e.name,
    e.job_title,
    e.department,
    e.entered_at,
    ( SELECT count(*) AS count
           FROM code_entries x
          WHERE x.code_id = c.id) AS entries
   FROM session_codes c
     JOIN sessions s ON s.id = c.session_id
     LEFT JOIN LATERAL ( SELECT x.id,
            x.code_id,
            x.session_id,
            x.device_id,
            x.name,
            x.job_title,
            x.department,
            x.entered_at
           FROM code_entries x
          WHERE x.code_id = c.id
          ORDER BY x.entered_at DESC
         LIMIT 1) e ON true
  WHERE is_instructor();
