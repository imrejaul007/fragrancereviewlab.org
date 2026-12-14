# Operations and launch gates

## Implemented source
Next.js responsive public website, database-backed directories and detail pages, search and country/category filters, comparison, accounts with hashed passwords and hashed sessions, pending community reviews/complaints/corrections, editor draft submission and separate reviewer approval, publication gate, SQL schema for sample and custody records, audit events for editorial decisions, preliminary scoring function and unit tests, public JSON API, sitemap, robots, health endpoint, CI.

## Not complete
No live database or hosting provisioned. No real company evidence, lab tests or external source imports. Sample/custody admin UI, private document uploads and verification, score persistence and evidence authentication, independent testing workflows, company right-of-reply UI, versioned corrections/withdrawals, ranked comparisons, purchase verification, account email verification/reset/deletion, granular permissions, anti-abuse beyond basic throttles, API rate limiting, accessibility audit, i18n, MCP protocol server, licensed Google/Trustpilot integrations, social research, multi-page sitemaps, structured data, monitoring, funding portal and legal registration are outstanding. Do not represent these as complete.

## Deployment
Provision dedicated PostgreSQL 16 database with TLS and least privilege, store credentials and random SESSION_SECRET outside Git, set PUBLIC_ORIGIN to the exact HTTPS origin, leave PUBLICATION_ENABLED=false. Use Node 22, run migrations as a separate privileged deployment step, install dependencies and build. Set reverse proxy to HTTPS, configure trusted host and rate limits. Never publish private evidence to Git. Use encrypted backups and test restoration. Create separate editor and reviewer accounts via a trusted operator. Before public use implement verified email, recovery, privacy/retention/deletion procedures and approved governance disclosure.

## Acceptance and rollback
CI must pass migration, scoring unit tests, build and smoke routes. Test unauthorized access, CSRF, moderation separation, duplicate reviews, private data leakage, missing database and publication-disabled behavior. Use a staging database for end-to-end tests. Roll back application by deploying the previous verified SHA; keep additive schema changes, restore from backup only after assessing data loss. Disable publication immediately for incidents. No production DNS or database changes made by this commit.

## Research controls
Before publication establish independent trustees, disclose all founder and distributor affiliations, require independent review of affiliated and competitor records, document sample selection and chain of custody, verify accreditation scope with third-party labs, offer right of reply and corrections, obtain source permissions, and publish methods and limitations. Scores are not legal or safety determinations. Never fabricate reviews, documents, purchase evidence or scientific results.

## Research operations extension
Added sample registration and append-only custody UI, linked evidence record IDs, separate assessment draft/reviewer flow with mandatory evidence coverage and conflict/safety blocking, published assessment API and public company score display, and a preliminary read-only JSON MCP endpoint. MCP client interoperability and end-to-end approval workflow remain unverified. Registration is now closed by default; enable only in private staging to bootstrap staff. The earlier outstanding list is superseded only for these specifically listed features; all other launch gates remain.

## Content programme
See CONTENT_ROADMAP.md. Educational draft guides and reporting templates are accessible but excluded from search indexing until independent editorial/technical approval. Geographic navigation provides filters, not evidence of completed investigations. No external ratings, fabricated companies or sample outcomes have been imported.
