\set ON_ERROR_STOP on
-- Run once against the local PostgreSQL 16+ maintenance database as its
-- trusted administrator. Refuses existing target database OR either role.
-- No credentials, deletes, host firewall changes or shared-schema changes.
DO $$
BEGIN
  IF current_database() <> 'postgres' THEN
    RAISE EXCEPTION 'Connect to the postgres maintenance database first';
  END IF;
  IF current_setting('server_version_num')::int < 160000 THEN
    RAISE EXCEPTION 'FRL requires PostgreSQL 16 or newer';
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname=current_user AND rolsuper) THEN
    RAISE EXCEPTION 'Trusted PostgreSQL administrator required';
  END IF;
  IF EXISTS (SELECT FROM pg_database WHERE datname='fragrance_review_lab')
    OR EXISTS (SELECT FROM pg_roles WHERE rolname IN ('fragrance_review_lab_owner','fragrance_review_lab_app')) THEN
    RAISE EXCEPTION 'Existing FRL database or role: stop and inspect, do not recreate';
  END IF;
END $$;

BEGIN;
CREATE ROLE fragrance_review_lab_owner LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE fragrance_review_lab_app LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
COMMIT;
CREATE DATABASE fragrance_review_lab OWNER fragrance_review_lab_owner TEMPLATE template0;
REVOKE ALL ON DATABASE fragrance_review_lab FROM PUBLIC;
GRANT CONNECT ON DATABASE fragrance_review_lab TO fragrance_review_lab_app;
\connect fragrance_review_lab
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO fragrance_review_lab_app;
-- Passwords must be set separately using interactive psql \password.
-- Run the migration as the owner, and then apply vps-runtime-grants.sql.
