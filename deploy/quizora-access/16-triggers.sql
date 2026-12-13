-- Quizora rebuild pack, step 7 of 8: triggers.
-- Run after 14-functions.sql, since every trigger calls one of its functions.
-- On a database that already has these triggers, drop them first or expect 'already exists'.

CREATE TRIGGER attempts_block_retake BEFORE INSERT ON public.attempts FOR EACH ROW EXECUTE FUNCTION quizora_block_retake();
CREATE TRIGGER t_attempt_delete AFTER DELETE ON public.attempts FOR EACH ROW EXECUTE FUNCTION trg_attempt_delete();
CREATE TRIGGER trg_attempts_after_insert AFTER INSERT ON public.attempts FOR EACH ROW EXECUTE FUNCTION attempts_after_insert();
CREATE TRIGGER trg_attempts_before_insert BEFORE INSERT ON public.attempts FOR EACH ROW EXECUTE FUNCTION attempts_before_insert();
CREATE TRIGGER t_code_attempt AFTER INSERT ON public.code_attempts FOR EACH ROW EXECUTE FUNCTION trg_code_attempt();
CREATE TRIGGER t_group_create AFTER INSERT ON public.groups FOR EACH ROW EXECUTE FUNCTION trg_group_create();
CREATE TRIGGER t_password_request AFTER INSERT ON public.password_requests FOR EACH ROW EXECUTE FUNCTION trg_password_request();
CREATE TRIGGER t_code_generate AFTER INSERT ON public.session_codes FOR EACH ROW EXECUTE FUNCTION trg_code_generate();
CREATE TRIGGER qz_guard_session_trainer BEFORE INSERT OR UPDATE ON public.sessions FOR EACH ROW EXECUTE FUNCTION qz_guard_session_trainer();
CREATE TRIGGER t_session_update AFTER UPDATE ON public.sessions FOR EACH ROW EXECUTE FUNCTION trg_session_update();
