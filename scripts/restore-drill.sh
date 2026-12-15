#!/bin/sh
# Only for the disposable postgres:16 CI service after the regression suite.
set -eu
test "$FRL_TEST_DB" = isolated
test "$POSTGRES_DB" = frl
test "$POSTGRES_USER" = frl
export PGUSER=frl
umask 077
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
# Use a fresh database. Never clean, drop or overwrite a pre-existing one.
createdb -T template0 frl_restore_test
pg_dump -Fc -f "$tmp/fixture.dump" frl
pg_restore --exit-on-error --single-transaction --dbname=frl_restore_test "$tmp/fixture.dump"
fingerprint() {
  psql -XqAt -v ON_ERROR_STOP=1 -d "$1" <<'SQL'
SELECT format(
  'SELECT %L, count(*), md5(coalesce(string_agg(h, '''' ORDER BY h), '''')) FROM (SELECT md5(to_jsonb(t)::text) AS h FROM public.%I t) q',
  tablename, tablename)
FROM pg_tables WHERE schemaname='public' ORDER BY tablename
\gexec
SELECT sequencename,last_value FROM pg_sequences WHERE schemaname='public' ORDER BY sequencename;
SQL
}
fingerprint frl > "$tmp/original"
fingerprint frl_restore_test > "$tmp/restored"
grep -q '^records|10[0-9][0-9][0-9]|' "$tmp/original"
test "$(cat "$tmp/original")" = "$(cat "$tmp/restored")"
echo "Restore verified across all public tables and sequences"
