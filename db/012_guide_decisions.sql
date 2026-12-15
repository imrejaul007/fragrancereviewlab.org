-- Preserve review history when a later withdrawal changes the current row.
CREATE TABLE guide_decisions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  review_id bigint NOT NULL REFERENCES guide_reviews,
  reviewer_id bigint NOT NULL REFERENCES accounts,
  decision text NOT NULL CHECK (decision IN ('approved','rejected','revoked')),
  notes text,
  credit text,
  source_checks jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(source_checks)='array'),
  decided_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (review_id,decision)
);

-- Record only the known decision, without reconstructing lost history.
INSERT INTO guide_decisions(review_id,reviewer_id,decision,notes,credit,decided_at)
SELECT id,reviewer_id,status,review_notes,reviewer_credit,reviewed_at
FROM guide_reviews WHERE status IN ('approved','rejected','revoked');
