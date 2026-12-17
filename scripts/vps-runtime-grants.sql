\set ON_ERROR_STOP on
-- Execute as the owner of the dedicated database. An alternate existing
-- restricted application role must be specified explicitly with -v.
\if :{?frl_runtime_role}
\else
  \set frl_runtime_role fragrance_review_lab_app
\endif
BEGIN;
SELECT set_config('frl.runtime_role', :'frl_runtime_role',true);
DO $$
DECLARE target text := current_setting('frl.runtime_role');
BEGIN
  IF current_database() <> 'fragrance_review_lab'
     OR NOT EXISTS (SELECT 1 FROM pg_database WHERE datname=current_database() AND datdba=(SELECT oid FROM pg_roles WHERE rolname=current_user)) THEN
    RAISE EXCEPTION 'Dedicated FRL database owner required';
  END IF;
  IF target !~ '^[a-z_][a-z0-9_]{2,62}$' OR target=current_user OR NOT EXISTS (
    SELECT 1 FROM pg_roles r WHERE rolname=target AND rolcanlogin AND NOT rolsuper
    AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolreplication AND NOT rolbypassrls
    AND NOT EXISTS (SELECT 1 FROM pg_auth_members m WHERE m.member=r.oid)
  ) THEN RAISE EXCEPTION 'Explicit restricted runtime role required'; END IF;
END $$;
-- Scope all changes to the dedicated database only.
REVOKE ALL ON DATABASE fragrance_review_lab FROM PUBLIC;
REVOKE ALL ON DATABASE fragrance_review_lab FROM :"frl_runtime_role";
GRANT CONNECT ON DATABASE fragrance_review_lab TO :"frl_runtime_role";
REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM :"frl_runtime_role";
GRANT USAGE ON SCHEMA public TO :"frl_runtime_role";
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM :"frl_runtime_role";
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM :"frl_runtime_role";
GRANT SELECT ON
  accounts, sessions, records, submissions, samples, custody_events,
  audit_events, throttles, assessments, research_tasks, guide_reviews,
  account_tokens, record_changes, moderation_checks, reviewer_recusals,
  daily_metrics, investigation_reports, guide_decisions, frl_migrations,
  visible_records, visible_assessments, source_observations, source_decisions,
  lab_measurements, lab_measurement_decisions, evidence_files, submission_cases, case_events, catalogue_assertions, catalogue_decisions, current_catalogue_assertions, evidence_disposals, provider_permissions, provider_permission_decisions, current_provider_permissions, provider_observation_status
TO :"frl_runtime_role";
GRANT INSERT, UPDATE ON accounts, records, submissions, assessments,
  research_tasks, guide_reviews, daily_metrics, throttles, account_tokens
TO :"frl_runtime_role";
GRANT INSERT, DELETE ON sessions TO :"frl_runtime_role";
GRANT DELETE ON account_tokens, throttles TO :"frl_runtime_role";
GRANT INSERT ON samples, custody_events, audit_events, record_changes,
  moderation_checks, reviewer_recusals, investigation_reports, guide_decisions,
  source_observations, source_decisions, lab_measurements, lab_measurement_decisions, evidence_files, submission_cases, case_events, catalogue_assertions, catalogue_decisions, provider_permissions, provider_permission_decisions
TO :"frl_runtime_role";
-- PostgreSQL requires UPDATE column privilege for SELECT ... FOR SHARE.
GRANT UPDATE (id) ON samples TO :"frl_runtime_role";
GRANT UPDATE (record_id) ON investigation_reports TO :"frl_runtime_role";
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO :"frl_runtime_role";
COMMIT;
