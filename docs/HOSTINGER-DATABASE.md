# Dedicated Hostinger VPS database

Target VPS provided by operator: `srv2260086.hstgr.cloud`.
Target database: `fragrance_review_lab`. Engine: PostgreSQL 16+. This is not a creation receipt. The VPS has not been accessed or verified by this change.

## Preflight (operator, on the VPS itself)

Open the Web Console for the intended server in Hostinger hPanel or use an authorized SSH session. Confirm the hostname and inspect OS, free disk and memory, existing PostgreSQL versions/clusters, current databases, backup state, application users, authentication rules and port bindings. Do not install/upgrade PostgreSQL, alter shared authentication or restart existing services blindly. If PostgreSQL 16+ is not already available, plan a separate instance or approved installation after checking the other applications. Never substitute an unrelated database. Obtain a current restorable backup.

Use a checked-out, verified main release of this repo on the server. Commands below assume a local PostgreSQL cluster whose trusted administrator is the Linux postgres user, TCP loopback on port 5432 with SCRAM authentication, Node 22+, and an operator terminal. Adapt the transport only after confirming the intended instance. Do not open 5432 to the Internet.

## Fresh isolated database only

From the repository root, with administrative permission:

```sh
sudo -u postgres psql -X -d postgres -f "$PWD/scripts/vps-create-database.sql"
```

The script refuses a pre-existing database or role; it does not erase, replace or adopt existing resources. A failure after role creation can leave partially created roles; inspect and resolve manually, do NOT drop them automatically. Check that the repository path is readable by the local postgres OS user. If an existing FRL database is found, stop: confirm its owner, usage and backup before planning an upgrade.

Set separate strong random passwords using the interactive psql password prompt (prefer a password manager; 64 random hexadecimal characters make connection URLs unambiguous):

```sh
sudo -u postgres psql -X -d postgres -c '\password fragrance_review_lab_owner'
sudo -u postgres psql -X -d postgres -c '\password fragrance_review_lab_app'
```

Do not put credentials in Git, chat, shell arguments, pasted logs or public paths. Inspect PostgreSQL's pg_hba.conf restrictions with the server administrator: permit the two roles only on fragrance_review_lab via the intended local transport, and reject other database and remote connections for these roles. Other databases may grant PUBLIC connect by default; database-specific restrictions must be verified separately. Do not overwrite shared pg_hba.conf.

## Migrate and grant

Use the owner credential only in the operator process. The examples use Bash and assume hexadecimal passwords. In the operator terminal:

```bash
npm ci --no-audit --no-fund
read -rsp 'FRL owner password: ' FRL_PASSWORD; echo
export DATABASE_URL="postgresql://fragrance_review_lab_owner:${FRL_PASSWORD}@127.0.0.1:5432/fragrance_review_lab"
unset FRL_PASSWORD
npm run migrate &&
  npm run migrate &&
  psql -X -h 127.0.0.1 -p 5432 -U fragrance_review_lab_owner -d fragrance_review_lab -W -f scripts/vps-runtime-grants.sql
unset DATABASE_URL
```

Repeat the reviewed grants after new migrations; new tables do not automatically receive runtime writes. Runtime credentials are **not** the migration owner. The runtime has data-level privileges only, including limited key-column update privileges needed by current row-lock queries; SQL grants do not independently enforce human review or prevent all tampering. Keep separate encrypted backups and monitor access.

Verify from the runtime credential locally (read-only, safe on a live FRL database):

```bash
read -rsp 'FRL application password: ' FRL_PASSWORD; echo
export DATABASE_URL="postgresql://fragrance_review_lab_app:${FRL_PASSWORD}@127.0.0.1:5432/fragrance_review_lab"
unset FRL_PASSWORD
node scripts/verify-vps-database.mjs
unset DATABASE_URL
```

Expected: status ok, database fragrance_review_lab, role fragrance_review_lab_app, exact current migration count, restrictedRuntime true. Failure is a blocker, not a reason to disable controls. This check does not assert network isolation, restore success, app health, or staffing.

## Application and launch

Configure the approved service's protected environment via its operator-managed secret store. Runtime DATABASE_URL must use the application role and the dedicated DB, not the owner or a shared account. Generate a separate random SESSION_SECRET. Keep publication, ratings, governance, community, registration, privacy and metrics gates closed until verified. Review all fields in .env.example. Use the correct approved HTTPS PUBLIC_ORIGIN at build and runtime; do not enable the public service until domain/TLS and ingress are verified. Do not use a shared .env or overwrite another project.

Apply the production operations runbook. Provision distinct real editor and reviewer accounts privately; confirm mail delivery and authorization. Check /api/health and the public monitor against the deployed origin, schedule encrypted off-host backups and expiry cleanup, and record an actual restore drill on a separate instance. Do not run synthetic regression or restore fixtures in production.

Operator receipt (complete only after actual execution): server hostname, PostgreSQL version, database and role names, migration count/check status, app release SHA, health status, backup/restore timestamp, network-isolation check, responsible operator. Never include connection secrets.
