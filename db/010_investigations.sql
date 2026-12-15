-- Published fields only. Receipts stay outside this database.
CREATE TABLE investigation_reports (
  record_id bigint PRIMARY KEY REFERENCES records,
  sample_id bigint NOT NULL REFERENCES samples,
  author_id bigint NOT NULL REFERENCES accounts,
  sku text NOT NULL CHECK(length(trim(sku)) BETWEEN 1 AND 120),
  provider text NOT NULL CHECK(length(trim(provider)) BETWEEN 2 AND 160),
  method text NOT NULL CHECK(length(trim(method)) BETWEEN 30 AND 2000),
  observations text NOT NULL CHECK(length(trim(observations)) BETWEEN 30 AND 3000),
  limitations text NOT NULL CHECK(length(trim(limitations)) BETWEEN 20 AND 1500),
  funding text NOT NULL CHECK(length(trim(funding)) BETWEEN 10 AND 500),
  performed_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX investigation_sample ON investigation_reports(sample_id);
CREATE INDEX sample_events ON custody_events(sample_id, id);
