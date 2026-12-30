# Hostinger release and encrypted backup (existing FRL only)

The earlier console verified a private PostgreSQL 16 container and an older application at /opt/fragrance-review-lab, not a fresh database. The latest console attempt on 17 December displayed the running VPS but could not open Web Console. Do not assume the newer app or migrations are deployed. See HOSTINGER-DATABASE.md.

## Build and stage a closed-gate release

Use an authorized server session and verified Git checkout. Confirm the exact image commit and CI result. Inspect the **existing** compose configuration privately (never dump environment or connection strings), DB owner and runtime role, mounted volumes, network and approved reverse proxy loopback port. If they differ from the observed deployment, stop to reconcile. Do not create another database or alter any shared proxy/firewall. The app-only compose example is NOT a replacement for the existing compose file.

1. Build from the exact verified commit: `docker build --build-arg PUBLIC_ORIGIN=https://fragrancereviewlab.org --build-arg FRL_RELEASE_SHA="$(git rev-parse HEAD)" -t fragrance-review-lab-local:"$(git rev-parse --short HEAD)" .`. The image builds with launch gates closed, runs as the non-root node user, checks schema health and includes migrations. No DB or mail secrets should be in build arguments, source or image.
2. Stage the same image in an isolated environment. The PUBLIC_ORIGIN used at runtime must match the build. The closed-gate build is for an information-site pilot only; do not enable publication/registration or modify static public disclosures at runtime without rebuilding and retesting with the approved public configuration.
3. Before migration, prepare a verified encrypted backup and demonstrate isolated restore; record current image, compose revision, env-file locations (not contents) and row counts. Stage migrations against that restored copy, check actual legacy table structure and runtime grants. Verify ownership and the migration manifest.
4. Drain only FRL. With the actual owner environment in the trusted migration process, apply migrations and the reviewed role grants. Verify using the restricted runtime connection. See HOSTINGER-DATABASE.md. Preserve the previous image and backup; do not automatically downgrade schema or restore over the live database on error.
5. Replace only the FRL app image in the existing deployment. If a separate app-only compose is appropriate, explicitly review the example against the actual project and network. Never run compose down -v; never expose PostgreSQL. Keep gates closed. Check container health, image revision, counts, canonical HTTPS origin, sitemap, public API and staff workflows without synthetic records. Run scripts/check-public.mjs only against the intended public origin. Record the real release receipt.

## Encrypted backups and scheduled operations

The included backup script encrypts a custom-format pg_dump stream directly with age. It writes no plaintext dump to the host, refuses a container not labelled as the intended FRL compose project, refuses a wrong database and requires a private operator-owned backup directory. It writes a checksum next to the encrypted archive. It does not change data, credentials or the database. The script neither provisions off-host storage nor deletes prior backups. The age private key must NOT be kept on the production VPS.

Generate the age key on the approved separate recovery machine, protect the private key independently, and provide ONLY its public recipient to the VPS. Install age via the approved OS package registry. Verify the existing project label and database admin identity. Prepare a private 0700 directory owned by the trusted operator (not served by the web app). Set FRL_DB_CONTAINER, FRL_BACKUP_DIR and FRL_BACKUP_RECIPIENT in a protected operator environment. Run `bash scripts/backup-existing-vps.sh` manually first, confirm checksum, copy the encrypted dump and checksum to approved off-host storage, then on the isolated recovery machine decrypt the archive and check it with pg_restore --list. Create a NEW disposable database on a separate postgres 16 instance and use pg_restore --exit-on-error --single-transaction. Compare actual counts and key records, migration ledger and roles; record restore date and duration. Never restore over production. Role definitions, app/owner credentials, separate vault key and configuration must be secured and recovery-tested independently. An encrypted DB dump alone is not full disaster recovery.

After approval, install the example systemd service/timer with actual reviewed paths, protected environment file, backup storage and monitoring destination. Confirm the first scheduled run, off-host replication and restore receipt. The timer is an example, not a live service. No cloud backup purchase is required by this example. The host currently reports a weekly provider backup schedule; it is not a verified FRL recovery copy. Choose retention and disposal separately after policy approval. Do not let backups fill the disk; monitor free space, failures, archive age and off-host availability. Schedule the existing operator expiry command (docs/OPERATIONS.md) only after confirming connection and retention policy. Test mail adapter delivery before public enrolment.

## Release acceptance

- CI image and database integration, production build and synthetic fixture checks are disposable tests, not production receipts.
- Verify app-only deployment and the actual HTTPS domain; DNS changes and security-sensitive network changes require the operator's separate specific approval.
- Preserve confidentiality: no actual secrets, private evidence or unapproved reviews in image, logs, backups shared with third parties or Git.
- Confirm external provider entitlements and genuine evidence, reviewer governance, privacy and mail before opening the applicable launch gates.

## Verify the running revision

Build with the full Git commit as FRL_RELEASE_SHA and the approved PUBLIC_ORIGIN. The health endpoint returns 503 if the runtime origin or release identifier differs from the compiled build. Unversioned development builds omit the revision. After deployment, run this from the verified release checkout with PUBLIC_ORIGIN set to the approved public URL.

```sh
FRL_EXPECTED_SHA="$(git rev-parse HEAD)" node scripts/check-public.mjs
```

A missing or different revision fails the probe, including when an older application still answers behind the proxy.
