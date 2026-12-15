ALTER TABLE accounts ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS closed_at timestamptz;
CREATE TABLE IF NOT EXISTS account_tokens(
 digest text PRIMARY KEY, account_id bigint REFERENCES accounts ON DELETE CASCADE NOT NULL,
 purpose text NOT NULL CHECK(purpose IN ('verify','recover')), expires_at timestamptz NOT NULL,
 UNIQUE(account_id,purpose)
);
ALTER TABLE records ADD COLUMN IF NOT EXISTS author_credit text;
ALTER TABLE records ADD COLUMN IF NOT EXISTS reviewer_credit text;
CREATE TABLE IF NOT EXISTS record_changes(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, record_id bigint NOT NULL REFERENCES records,
 actor_id bigint NOT NULL REFERENCES accounts, operation text NOT NULL CHECK(operation IN ('withdraw','correct')),
 public_note text NOT NULL, previous_body text NOT NULL, changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS record_changes_idx ON record_changes(record_id,changed_at DESC);
CREATE TABLE IF NOT EXISTS moderation_checks(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, submission_id bigint NOT NULL REFERENCES submissions,
 reviewer_id bigint NOT NULL REFERENCES accounts, decision text NOT NULL CHECK(decision IN ('verify','revoke','representative','remove')),
 reference text NOT NULL, reviewed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS public_records_id ON records(kind,id) WHERE status='published';
CREATE INDEX IF NOT EXISTS message_order ON submissions(record_id,id DESC) WHERE status='published';
CREATE TABLE IF NOT EXISTS reviewer_recusals(
 reviewer_id bigint NOT NULL REFERENCES accounts, company_id bigint NOT NULL REFERENCES records,
 PRIMARY KEY(reviewer_id,company_id)
);
-- Retire legacy ratings that cannot demonstrate distinct supported criteria.
UPDATE assessments a SET status='superseded'
WHERE status='published' AND (
 NOT (criteria ?& ARRAY['testing','documentation','identity']) OR
 EXISTS(SELECT 1 FROM jsonb_each(criteria) e WHERE length(trim(coalesce(e.value->>'rationale','')))<30)
 OR (SELECT count(*)<>count(DISTINCT value->>'evidenceId') FROM jsonb_each(criteria))
);
