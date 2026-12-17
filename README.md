# Fragrance Review Lab
Evidence-led global fragrance research and consumer review platform. Domain: https://fragrancereviewlab.org. Nonprofit initiative in formation; registration and independence are not yet verified.

## Run locally
Node 22+, PostgreSQL 16+. Copy .env.example to .env.local, set DATABASE_URL and SESSION_SECRET (at least 32 random characters). Run npm install, npm run migrate (export DATABASE_URL in shell), npm run dev. Use the private staff provisioning command in docs/OPERATIONS.md with separate people for editing and review. Keep public enrollment closed until the operator has verified the full account workflow. Enable publication only after governance launch gates are met. No seeded reviews, scores, test results or companies.

npm test checks scoring rules; npm run build compiles; CI provisions a test PostgreSQL database. See docs/OPERATIONS.md for scope, deployment, limitations and launch gates. Public records have no rating until independent evidence exists. Private source documents must not be committed or uploaded to public paths.

## Dedicated production database and mission audit
See [Hostinger VPS database setup](docs/HOSTINGER-DATABASE.md) for a fresh isolated PostgreSQL database, separate migration and runtime roles and read-only verification. The [original mission gap audit](docs/PLAN-GAP-AUDIT-2026-12-16.md) separates code coverage from operational evidence. Neither document establishes that the VPS was provisioned.

## Reproducible container deployment
The Dockerfile builds a closed-gate release without database credentials. The [existing VPS deployment and encrypted backup runbook](docs/HOSTINGER-RELEASE.md) includes an app-only compose example and backup scheduler examples. Do not replace the existent database or network. CI checks the runtime image with isolated data and rehearses encrypted backup recovery; actual deployment and off-host recovery still need a verified operator receipt.
