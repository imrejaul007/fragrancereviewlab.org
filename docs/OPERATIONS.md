# Production operations and release checks

## Deploy a limited information site

1. Confirm the exact domain and registration with the operator. On the audit date both DNS resolution and registry lookup failed. Confirm delegation, apex records, www redirect, trusted TLS and a single canonical host before promoting a build.
2. Use Node 22, npm ci and PostgreSQL 16. Save a restorable snapshot. Give a migration role DDL access and a separate runtime role only the necessary data and sequence grants. Keep credentials outside the repository. Configure PUBLIC_ORIGIN as a bare HTTPS origin without a path. Use the same value for build and runtime. Supply a long random SESSION_SECRET and DATABASE_URL.
3. Run npm run migrate before starting the new code. The first tracked migration run replays the idempotent baseline and records SHA-256 checksums. Later changes must use a new numbered SQL file. Migration 007 supersedes historical published ratings that fail the evidence requirements. Inspect affected assessments on a staging copy before upgrading. Test rollback by restoring the snapshot and prior release in isolation.
4. Run npm test and npm run build. Start using npm start behind an HTTPS reverse proxy. Preserve forwarded host, original scheme, request body and streaming. Rate limit signup, mail, submissions and feeds at the trusted ingress. Do not serve stale responses for private data, withdrawn records, guide approvals or embeds. Check native 404s and 503 responses through the proxy.
5. Run node scripts/check-public.mjs against the configured origin. Configure an external scheduler with an alert destination, MIN_PUBLIC_URLS and MIN_APPROVED_GUIDES based on the last approved inventory. Check home, health, robots, XML, source links, mail and certificate expiry after each release. Test from two independent networks. Record the production SHA and timestamp.

## Controls

- PUBLIC_DISPLAY_ENABLED=false temporarily returns service errors for research, guide and feed reads, including previously published items. Keep staff tools available for remediation. The educational introduction and independent static information pages remain accessible. Confirm that caches have expired. This is separate from preventing new approvals.
- PUBLICATION_ENABLED=false blocks publishing and suppresses approved education feeds. It does not withdraw existing records. Set true only for a reviewed launch. Guide approval is tied to the exact revision digest. Content changes require a new review. Withdraw incorrect evidence in the decisions workspace and verify downstream pages and feeds.
- GOVERNANCE_APPROVED and RATINGS_ENABLED default off. Set neither based on software alone. Obtain and publish verified ownership, funding, panel credentials, sponsor relationships, conflict exclusions and complaint procedures. The governance page describes the unverified prelaunch state. Update it with verified facts before changing these controls. The first switch is required for record and submission release. Both are required for new scores.
- Use separate editor and reviewer accounts. A trusted operator can create staff accounts using the private command below. Never give a submitter the reviewer's identity. Register reviewer recusals for affiliations and competitor relationships. Restrict access to sensitive case documents outside the public application. Evidence ID reuse is deliberately rejected. When a report covers several criteria, create separately substantiated evidence records with the precise method and observation for each. A generic reference is insufficient. Test supersession on a corrected or withdrawn source.
- PRIVACY_APPROVED, REGISTRATION_ENABLED and COMMUNITY_ENABLED default off. Before enabling public enrollment, replace prelaunch text with the verified controller, contact, region-specific retention schedule, backup deletion procedures and review rights. Configure CONTACT_EMAIL, MAIL_WEBHOOK_URL and MAIL_WEBHOOK_SECRET. The operator's HTTPS mail adapter receives a bearer-authenticated POST containing to, purpose (verify or recover), code and expiresMinutes. It must deliver the code only to the named address, return 2xx on acceptance, and avoid logging the secret or code. Codes are hashed, single-use and expire in 15 minutes. Expire old tokens, sessions and throttle entries on a monitored schedule. Recovery applies only to verified consumer accounts. Test real delivery, redemption, expiry, account closure and feed removal before opening registration.
- Purchase and representative checks are manual. Record only an opaque case reference. Require evidence of authority for replies. Account closure removes publication and anonymizes the account in the active database. It cannot recall copied content, retained case records or backups.
- Run regression and smoke scripts only on disposable isolated CI databases. The regression script creates synthetic records that must never be deployed.

## Private staff provisioning

After migration, use a trusted database operator environment with DATABASE_URL configured. Run `node scripts/operations.mjs provision` with a single JSON object piped to standard input from a secret manager. Supply string fields `role` (editor or reviewer), `email`, `name` and `secret` (16–128 characters, no surrounding whitespace). Keep credentials out of arguments, shell history, logs and repository files. Use a different verified person for each role and provide their credentials privately.

The command creates one new account and an audit event atomically. It refuses existing emails, including consumer accounts. It leaves email verification, public registration, governance, ratings and publishing unchanged. Verify sign-in and role separation in staging before production.

## Expiring account data

Run `node scripts/operations.mjs expire` for a counts-only preview. Schedule `node scripts/operations.mjs expire --apply` with the trusted operator to delete expired sessions, verification and recovery codes, and throttling entries. Check its exit status and monitor counts. It preserves valid entries, submissions, staff decisions and accounts.

## Status and monitoring

CI validates migration replay, unit tests, compilation, empty database smoke tests and a synthetic catalog. The public host, deployment, independent human review, source scope, ratings, production database, email delivery and search visibility require separate verification. Use docs/SEARCH_INTENT_OPERATIONS.md for Search Console exports. Never treat keyword suggestions or a draft translation as traffic or local research.

## Aggregate measurement

METRICS_ENABLED is off by default. Use the same value at build and runtime. When enabled, visitors can opt in and out in the footer. The application stores only daily section and event totals in UTC. A review event counts a form submission attempt, not a published review. These self-selected counts can include repeated visits and cannot measure rankings. Apply ingress rate limits and approve infrastructure log retention before activation.

## Language review

The language checklists have separate revision records in the editorial workspace. Their digest includes the source revision, translated checklist, introduction and notice. A native reviewer checks equivalence and applicability. Both the source guide and the translation require distinct editor and reviewer decisions before indexing. Only reviewed checklist equivalents receive reciprocal language links. Full English articles are not represented as exact equivalents of a short checklist. Recheck country-specific claims and links with the appropriate local expert. Run node scripts/check-sources.mjs for a dated reference inspection list. A 200 response alone does not establish suitability.

## Release verification and recovery

Deploy the db directory with the application and start it from the repository root. Run npm run migrate before routing traffic to the new release. The health endpoint now checks the ordered migration names, checksums and core columns. A stale release can return 503 after a schema change. For an upgrade, drain the previous version and keep its matching snapshot until the new build passes verification. An intentional display pause can leave health green while research endpoints return 503.

The validation workflow creates a synthetic catalog, dumps the isolated service, restores into a fresh database, compares table contents and sequence values and reruns migrations. This exercise covers the disposable service only. Keep encrypted production backups off the host, monitor job completion and periodically restore a real backup on an isolated system with mail and outbound integrations disabled. Record the date, restore duration, last recovered transaction and operator sign-off. Never point the regression or restore drill at production.

Use /admin/decisions to look up published entries. Correct the title, summary and body together. A stale form requires a fresh review. A withdrawal removes the record and prior corrections from public display. Its public notice, kind and numeric record ID remain in /corrections and /api/v1/changes. Do not put protected details in a reason. External consumers should reconcile their stored IDs against the current feed as well as reading changes.


## Portal release and research records

Apply migrations 009 and 010 before enabling this release. The health check now requires the report, guide, assessment and review columns. Roll back application code first if necessary. Do not drop collected reports. Test on an isolated database with the normal CI suite. The regression script expects an empty database and writes synthetic fixtures.

The current checklist uses catalogue names as stable keys. Update content/buyer-topics.json and its tests whenever the product catalogue changes. Check the group questions and related guide manually. All 195 markets can use general purchasing questions. Only markets in country-guide-map.json receive local references. A matched topic or checklist is not a completed test.

### Operator and staff setup

Supply the verified public operator, jurisdiction, monitored contact, retention notice, ownership, funding and review panel through the matching settings in .env.example. These are public strings. Never enter passwords, private names without consent or private evidence. An approval flag alone no longer opens registration, community intake or record release. Missing governance disclosures or RATINGS_ENABLED=false also hide existing Trust Index results on the website, assessment API, AI tools and widgets. This does not delete scores. The public display pause remains separate. Do not use dummy disclosures to bootstrap staff. Have the operator provision the initial staff privately.

Visit /admin/readiness with a staff session to review the switches, counts, language decisions and market backlog. Check verified delivery and recovery with the actual mail adapter and independent staff before opening accounts. Confirm the contact page on the deployed origin. A missing contact address disables email links. No contact messages are stored on that page.

### Research workflow

1. Start with a reviewed, published company. For a product draft give its parent company, public evidence and disclosures. In Research operations register a sample with its batch and an opaque case code referencing the private proof. Keep evidence documents in controlled storage outside the site.
2. Append custody events. The author attaches one report to the draft, identifying the public SKU, evaluation provider, date, method, observations, limitations and funding. Review all public fields for confidentiality. A laboratory report uses a product already published under the same company. A sample acquired without a private reference must have its provenance resolved before use.
3. A separate reviewer checks custody, original evidence, conflicts, sample identity and public redactions. The report is mandatory for new product and laboratory releases. The author, custodian and anyone recorded as handling the sample cannot approve it. Rejected drafts require a new submission and slug. Older records are not automatically reclassified.
4. To replace a structured report, withdraw the original, document the reason, then create a fresh case and review. A body correction alone does not change the attached report. Inspect any dependent records. Confirm removal from the website, feeds, partner displays and summaries.

## Public monitor

The Verify public research site workflow is disabled unless both repository variables FRL_MONITOR_ENABLED=true and FRL_PUBLIC_ORIGIN are set. Use the canonical HTTPS origin without a path. It requires no production credential. Run it manually after activation and check the scheduled result each day. Configure a responsible maintainer to receive GitHub Actions failure notifications. Verify delivery with an approved staging exercise.

The public workflow checks DNS, the HTTPS certificate, required public contact link, HTTP status, canonical URLs, single page headings, sitemap partitions and the public feeds. FRL_MIN_TLS_DAYS defaults to 14. FRL_MIN_URLS defaults to 15. Set FRL_MIN_RECORDS, FRL_MIN_GUIDES and FRL_MIN_CHECKLISTS to approved operational minimums. These inventory checks default to zero until there is a real release. An intentional withdrawal can lower a count. Investigate before changing a threshold. The local CI check skips TLS on loopback and permits a closed contact channel.

Apply migrations through 012 before routing traffic. Keep all source review notes private. See [Reference review](SOURCE-REVIEW.md) for the scope checks and follow-up list.

## Private vault lifecycle

Apply migration 018 and the reviewed runtime grants. Follow [Vault maintenance](VAULT-MAINTENANCE.md) to verify, rotate and explicitly dispose of retained evidence with a genuine authorized case. There is no default automatic expiry or erasure claim. The owner-only commands are closed by default for mutation, require a matching dedicated database and preserve source decisions and unrelated evidence. CI uses a rolled-back fixture, not a production recovery receipt.

## Inspect all 15 delivery phases

Run `node scripts/inspect-existing-vps-db.mjs` with the private runtime DATABASE_URL for fragrance_review_lab. Keep the JSON private. The report reads one consistent snapshot, counts each known table once, and lists missing tables, empty tables and manual checks by phase. An empty dispute or disposal history can be normal. Counts include drafts and historical decisions. They do not prove current approvals, valid evidence, deployment or launch readiness. Review the actual evidence with the relevant independent staff before changing gates.
