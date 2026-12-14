CREATE TABLE IF NOT EXISTS assessments (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, company_id bigint NOT NULL REFERENCES records, author_id bigint NOT NULL REFERENCES accounts,
 reviewer_id bigint REFERENCES accounts, criteria jsonb NOT NULL, coverage integer NOT NULL CHECK(coverage BETWEEN 0 AND 100),
 score integer CHECK(score BETWEEN 0 AND 100), result_status text NOT NULL, conflicts boolean NOT NULL, safety_concern boolean NOT NULL,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','rejected','superseded')), created_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz,
 CHECK(status<>'published' OR (reviewer_id IS NOT NULL AND reviewer_id<>author_id AND published_at IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_current_assessment ON assessments(company_id) WHERE status='published';
CREATE INDEX IF NOT EXISTS records_parent ON records(parent_id,status);
