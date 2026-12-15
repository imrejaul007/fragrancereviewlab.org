\set ON_ERROR_STOP on
-- Run as the dedicated owner after every migration. No default grants:
-- new tables do not acquire write access until a reviewed grant is added.
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'fragrance_review_lab' OR current_user <> 'fragrance_review_lab_owner'
     OR NOT EXISTS (SELECT 1 FROM pg_database WHERE datname=current_database() AND datdba=(SELECT oid FROM pg_roles WHERE rolname=current_user)) THEN
    RAISE EXCEPTION 'Dedicated FRL database owner required';
  END IF;
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM fragrance_review_lab_app;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM fragrance_review_lab_app;
GRANT SELECT ON
  accounts, sessions, records, submissions, samples, custody_events,
  audit_events, throttles, assessments, research_tasks, guide_reviews,
  account_tokens, record_changes, moderation_checks, reviewer_recusals,
  daily_metrics, investigation_reports, guide_decisions, frl_migrations,
  visible_records, visible_assessments, source_observations, source_decisions
TO fragrance_review_lab_app;
GRANT INSERT, UPDATE ON accounts, records, submissions, assessments,
  research_tasks, guide_reviews, daily_metrics, throttles, account_tokens
TO fragrance_review_lab_app;
GRANT INSERT, DELETE ON sessions TO fragrance_review_lab_app;
GRANT DELETE ON account_tokens, throttles TO fragrance_review_lab_app;
GRANT INSERT ON samples, custody_events, audit_events, record_changes,
  moderation_checks, reviewer_recusals, investigation_reports, guide_decisions,
  source_observations, source_decisions
TO fragrance_review_lab_app;
-- PostgreSQL requires an UPDATE column privilege for SELECT ... FOR SHARE.
-- Limit this to the keys of the two locked, otherwise insert-only tables.
GRANT UPDATE (id) ON samples TO fragrance_review_lab_app;
GRANT UPDATE (record_id) ON investigation_reports TO fragrance_review_lab_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO fragrance_review_lab_app;
COMMIT;
