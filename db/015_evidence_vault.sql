-- Encrypted, private, bounded PDF evidence. No public API/view references.
CREATE TABLE evidence_files (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 observation_id bigint NOT NULL REFERENCES source_observations,
 uploader_id bigint NOT NULL REFERENCES accounts,
 label text NOT NULL CHECK(length(trim(label)) BETWEEN 2 AND 120),
 sha256 text NOT NULL CHECK(sha256 ~ '^[a-f0-9]{64}$'),
 key_id text NOT NULL CHECK(key_id ~ '^[a-f0-9]{16}$'),
 bytes int NOT NULL CHECK(bytes BETWEEN 5 AND 2097152),
 nonce bytea NOT NULL CHECK(octet_length(nonce)=12),
 tag bytea NOT NULL CHECK(octet_length(tag)=16),
 ciphertext bytea NOT NULL CHECK(octet_length(ciphertext)=bytes),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(observation_id,sha256)
);
CREATE INDEX evidence_files_observation ON evidence_files(observation_id,id DESC);
