CREATE TABLE IF NOT EXISTS accounts (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, email text UNIQUE NOT NULL, display_name text NOT NULL, password_hash text NOT NULL,
 role text NOT NULL DEFAULT 'consumer' CHECK(role IN ('consumer','editor','reviewer')), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash text PRIMARY KEY, account_id bigint NOT NULL REFERENCES accounts ON DELETE CASCADE, expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS records (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 kind text NOT NULL CHECK(kind IN ('company','product','test','document','research','alert','verification','country','correction')),
 slug text NOT NULL CHECK(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL, summary text NOT NULL,
 body text NOT NULL, country text CHECK(country IS NULL OR country ~ '^[A-Z]{2}$'), category text,
 parent_id bigint REFERENCES records, author_id bigint NOT NULL REFERENCES accounts, reviewer_id bigint REFERENCES accounts,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','withdrawn')),
 affiliation text NOT NULL DEFAULT 'Not assessed', evidence jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(evidence)='array'),
 published_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(kind,slug), CHECK(status <> 'published' OR (reviewer_id IS NOT NULL AND reviewer_id <> author_id AND published_at IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS submissions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, account_id bigint NOT NULL REFERENCES accounts, record_id bigint NOT NULL REFERENCES records,
 kind text NOT NULL CHECK(kind IN ('review','complaint','response','correction')),
 rating integer CHECK(rating BETWEEN 1 AND 5), body text NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','rejected')),
 purchase_status text NOT NULL DEFAULT 'unverified' CHECK(purchase_status IN ('unverified','verified')),
 moderator_id bigint REFERENCES accounts, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK((kind='review' AND rating IS NOT NULL) OR (kind<>'review' AND rating IS NULL)),
 CHECK(status<>'published' OR (moderator_id IS NOT NULL AND moderator_id<>account_id))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_review_per_account ON submissions(account_id,record_id) WHERE kind='review';
CREATE TABLE IF NOT EXISTS samples (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, product_id bigint NOT NULL REFERENCES records, sample_code text UNIQUE NOT NULL, batch text,
 acquisition text NOT NULL CHECK(acquisition IN ('retail_purchase','wholesale_purchase','donated','other')), acquired_on date NOT NULL,
 custodian_id bigint NOT NULL REFERENCES accounts, private_reference text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS custody_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, sample_id bigint NOT NULL REFERENCES samples, actor_id bigint NOT NULL REFERENCES accounts,
 event text NOT NULL, occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor_id bigint REFERENCES accounts, action text NOT NULL, subject text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS throttles (key text PRIMARY KEY, count integer NOT NULL, expires_at timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS records_public ON records(kind,status,published_at DESC);
CREATE INDEX IF NOT EXISTS submissions_public ON submissions(record_id,status);
