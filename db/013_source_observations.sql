-- Private acquisition, identity, documentation and reputation evidence.
-- These observations are not published records or assessment criteria.
CREATE TABLE source_observations (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 company_id bigint NOT NULL REFERENCES records,
 product_id bigint REFERENCES records,
 sample_id bigint REFERENCES samples,
 category text NOT NULL CHECK(category IN ('identity','procurement','document','listing','reputation','social','service')),
 source_label text NOT NULL CHECK(length(trim(source_label)) BETWEEN 2 AND 160),
 source_url text CHECK(source_url IS NULL OR (source_url LIKE 'https://%' AND length(source_url)<=1000)),
 observed_on date NOT NULL,
 proof_ref text NOT NULL CHECK(proof_ref ~ '^[A-Za-z0-9_-]{6,64}$'),
 summary text NOT NULL CHECK(length(trim(summary)) BETWEEN 20 AND 2000),
 limitations text NOT NULL CHECK(length(trim(limitations)) BETWEEN 15 AND 1000),
 details jsonb NOT NULL CHECK(jsonb_typeof(details)='object'),
 author_id bigint NOT NULL REFERENCES accounts,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK((category='procurement' AND sample_id IS NOT NULL AND product_id IS NOT NULL)
       OR (category<>'procurement' AND sample_id IS NULL)),
 CHECK(category NOT IN ('identity','listing','reputation','social') OR source_url IS NOT NULL)
);
CREATE INDEX source_observations_company ON source_observations(company_id,id DESC);
CREATE INDEX source_observations_category ON source_observations(category,id DESC);
CREATE TABLE source_decisions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 observation_id bigint NOT NULL REFERENCES source_observations,
 reviewer_id bigint NOT NULL REFERENCES accounts,
 stage text NOT NULL CHECK(stage IN ('review','withdraw')),
 outcome text NOT NULL CHECK(outcome IN ('source-confirmed','source-discrepancy','insufficient','withdrawn')),
 rationale text NOT NULL CHECK(length(trim(rationale)) BETWEEN 30 AND 2000),
 decided_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(observation_id,stage),
 CHECK((stage='withdraw')=(outcome='withdrawn'))
);
