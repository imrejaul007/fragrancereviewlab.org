-- Minimal private receipt for deliberate, authorized disposal from the active DB.
-- No foreign key to the deleted file; no label, digest, original contents or key.
CREATE TABLE evidence_disposals (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 file_id bigint NOT NULL UNIQUE CHECK(file_id>0),
 observation_id bigint NOT NULL REFERENCES source_observations,
 editor_id bigint NOT NULL REFERENCES accounts,
 reviewer_id bigint NOT NULL REFERENCES accounts,
 case_ref text NOT NULL CHECK(case_ref ~ '^[A-Za-z0-9_-]{6,64}$'),
 disposed_at timestamptz NOT NULL DEFAULT now(),
 CHECK(editor_id<>reviewer_id)
);
CREATE INDEX evidence_disposals_observation ON evidence_disposals(observation_id,id DESC);
