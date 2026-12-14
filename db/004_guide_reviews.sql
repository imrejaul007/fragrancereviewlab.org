CREATE TABLE IF NOT EXISTS guide_reviews (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 slug text NOT NULL, digest text NOT NULL CHECK(digest ~ '^[a-f0-9]{64}$'),
 editor_id bigint NOT NULL REFERENCES accounts, reviewer_id bigint REFERENCES accounts,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','revoked')),
 source_notes text NOT NULL, review_notes text, reviewer_credit text,
 submitted_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz,
 CHECK(status='pending' OR (reviewer_id IS NOT NULL AND reviewer_id<>editor_id AND reviewed_at IS NOT NULL)),
 CHECK(status<>'approved' OR (reviewer_credit IS NOT NULL AND length(trim(reviewer_credit))>0)),
 UNIQUE(slug,digest)
);
CREATE INDEX IF NOT EXISTS guide_reviews_current ON guide_reviews(slug,status);
