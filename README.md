# Fragrance Review Lab
Evidence-led global fragrance research and consumer review platform. Domain: https://fragrancereviewlab.org. Nonprofit initiative in formation; registration and independence are not yet verified.

## Run locally
Node 22+, PostgreSQL 16+. Copy .env.example to .env.local, set DATABASE_URL and SESSION_SECRET (at least 32 random characters). Run npm install, npm run migrate (export DATABASE_URL in shell), npm run dev. For private staging only, configure the enrollment controls and mail adapter documented in docs/OPERATIONS.md to create a normal account, then a trusted database operator can promote it using parameterized SQL: UPDATE accounts SET role='editor' WHERE email=$1; create a separate reviewer account with role='reviewer'. Never promote the same person to both. Set PUBLICATION_ENABLED=true only after governance launch gates are met. Close registration again after creating staff accounts. No seeded reviews, scores, test results or companies.

npm test checks scoring rules; npm run build compiles; CI provisions a test PostgreSQL database. See docs/OPERATIONS.md for scope, deployment, limitations and launch gates. Public records have no rating until independent evidence exists. Private source documents must not be committed or uploaded to public paths.
