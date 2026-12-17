#!/usr/bin/env bash
# Production-safe, encrypted stream backup of the existing dedicated FRL database.
# Install age from an approved distribution; keep the age PRIVATE key off the VPS.
set -Eeuo pipefail
umask 077
: "${FRL_DB_CONTAINER:?exact existing FRL PostgreSQL container required}"
: "${FRL_BACKUP_DIR:?private existing directory required}"
: "${FRL_BACKUP_RECIPIENT:?age public encryption recipient required}"
[[ "$FRL_DB_CONTAINER" =~ ^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$ ]] || exit 1
[[ "$FRL_BACKUP_RECIPIENT" =~ ^age1[0-9a-z]{58}$ ]] || { echo 'Expected an age public recipient' >&2; exit 1; }
for exe in docker age sha256sum flock stat mktemp; do command -v "$exe" >/dev/null; done
[[ "$FRL_BACKUP_DIR" = /* && -d "$FRL_BACKUP_DIR" && ! -L "$FRL_BACKUP_DIR" ]] || exit 1
[[ "$(stat -c '%a:%u' -- "$FRL_BACKUP_DIR")" == "700:$(id -u)" ]] || { echo 'Backup directory must belong to this operator with mode 700' >&2; exit 1; }
project=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$FRL_DB_CONTAINER")
[[ "$project" == fragrance-review-lab ]] || { echo 'Wrong compose project' >&2; exit 1; }
exec 9>"$FRL_BACKUP_DIR/.backup.lock"
flock -n 9 || { echo 'Backup already running' >&2; exit 1; }
# Use the DB container's existing postgres administrative identity, never print it
# or pass a password in command arguments. Stop if the named dedicated DB is absent.
docker exec "$FRL_DB_CONTAINER" sh -ec '
 test -n "$POSTGRES_USER"
 test "$(psql -XAt -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d fragrance_review_lab -c "SELECT current_database()")" = fragrance_review_lab
'
stamp=$(date -u +%Y%m%dT%H%M%SZ)
target="$FRL_BACKUP_DIR/fragrance_review_lab-$stamp.dump.age"
[[ ! -e "$target" && ! -e "$target.sha256" ]] || exit 1
tmp=$(mktemp "$FRL_BACKUP_DIR/.backup-XXXXXXXX")
sum=$(mktemp "$FRL_BACKUP_DIR/.checksum-XXXXXXXX")
trap 'rm -f -- "$tmp" "$sum"' EXIT
docker exec "$FRL_DB_CONTAINER" sh -ec '
 pg_dump --format=custom --no-password -U "$POSTGRES_USER" -d fragrance_review_lab
' | age -r "$FRL_BACKUP_RECIPIENT" > "$tmp"
[[ -s "$tmp" ]]
# No plaintext archive is written on the host. Publish only after both programs exit.
digest=$(sha256sum -- "$tmp" | cut -d " " -f1)
printf '%s  %s\n' "$digest" "$(basename "$target")" > "$sum"
mv -n -- "$tmp" "$target"
mv -n -- "$sum" "$target.sha256"
(cd "$FRL_BACKUP_DIR" && sha256sum -c -- "$(basename "$target.sha256")")
echo "Encrypted FRL snapshot complete: $(basename "$target")"
