# Quizora staff permissions

Deploy the SQL migration and the matching Preview assets together. The verification file is a read-only acceptance check bundled inside the migration transaction immediately before its final `commit;`. If any assertion fails, stop the transaction and do not publish the Preview assets. Recheck that both the result policy and the UI are live before reporting completion.

| Resource | Admin | Supervisor | Trainer | Data entry | Viewer |
|---|---|---|---|---|---|
| Results | Read all, delete via RPC | Read all, delete via RPC | Read assigned sessions | No access | No access |
| Attendance | Read/write | Read/write | Read/write assigned sessions | Read/write | Read only |
| Leaves | Read/write | Read/write | Read assigned groups | Read/write | Read only |
| PDF materials | Read/write | Read/write | Read, write for assigned sessions | Read/write | Read only |
| Account role, login email, activation | Admin account management only; no direct writes | No writes | No writes | No writes | No writes |
| Directory and subject links | Read/write | Read/write | Read only | Read/write | Own account row only |
| Password requests | Read/update; submit | Submit only | Submit only | Submit only | Submit only |
| Audit log | Read | Read | No access | No access | No access |
| Admin inbox | Read/update | No access | No access | No access | No access |
| Session codes | Read/issue/update | Read/issue/update | Read/issue/update for assigned sessions | Read only for roster | No access |
| Rejected-code log | Read | Read | No access | No access | No access |

Public PDF reading remains available for students. Anonymous quiz submission, scoring, and browser-based attempt history remain unchanged; this does not isolate two people using the same browser profile. The migration never rewrites an attempt or a leave. Session IDs `1` and `2` in `G1` are assigned explicitly to the demonstration trainer account if their verified dates match. A database administrator controls `trainer_id`; editing the display name does not assign access.

The isolated PostgreSQL fixture uses `@electric-sql/pglite` and includes an unassigned third session so that the difference between administrator and trainer results is observable. It asserts denial of direct role updates, read-only viewer access, and the treatment of assigned/unassigned materials. It does not replace production acceptance checks or verification through the website.
