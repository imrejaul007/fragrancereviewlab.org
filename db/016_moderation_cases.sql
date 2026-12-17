-- Private, append-only submission integrity/dispute cases. No automatic judgments.
CREATE TABLE submission_cases(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 submission_id bigint NOT NULL UNIQUE REFERENCES submissions,
 opened_by bigint NOT NULL REFERENCES accounts,
 case_kind text NOT NULL CHECK(case_kind IN ('review-integrity','complaint','response','correction')),
 reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 30 AND 1500),
 opened_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE case_events(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 case_id bigint NOT NULL REFERENCES submission_cases,
 reviewer_id bigint NOT NULL REFERENCES accounts,
 status text NOT NULL CHECK(status IN ('investigating','awaiting-evidence','resolved','reopened')),
 note text NOT NULL CHECK(length(trim(note)) BETWEEN 30 AND 1500),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_events_latest ON case_events(case_id,id DESC);
CREATE INDEX submission_integrity_recent ON submissions(record_id,created_at DESC)
 WHERE kind='review' AND status IN ('pending','published');
CREATE INDEX submission_integrity_text ON submissions(record_id,md5(lower(regexp_replace(trim(body),'[[:space:]]+',' ','g'))))
 WHERE kind='review' AND status IN ('pending','published');
