CREATE TABLE IF NOT EXISTS research_tasks (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, kind text NOT NULL CHECK(kind IN ('company','product','test','document','country','comparison','research','translation','content-review')),
 title text NOT NULL, country text CHECK(country IS NULL OR country ~ '^[A-Z]{2}$'), source_url text, notes text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','collecting','review','blocked','done')),
 created_by bigint NOT NULL REFERENCES accounts, record_id bigint REFERENCES records, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS research_tasks_status ON research_tasks(status,kind,created_at);
