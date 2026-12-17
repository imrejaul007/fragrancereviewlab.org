-- Private evidence-backed entity relations and SKU catalogue. No public projection.
CREATE TABLE catalogue_assertions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 kind text NOT NULL CHECK(kind IN ('relationship','variant','offer','batch')),
 company_id bigint NOT NULL REFERENCES records,
 related_company_id bigint REFERENCES records,
 product_id bigint REFERENCES records,
 variant_id bigint REFERENCES catalogue_assertions,
 sample_id bigint REFERENCES samples,
 source_id bigint NOT NULL REFERENCES source_observations,
 details jsonb NOT NULL CHECK(jsonb_typeof(details)='object'),
 limitations text NOT NULL CHECK(length(trim(limitations)) BETWEEN 20 AND 1000),
 author_id bigint NOT NULL REFERENCES accounts,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (
 (kind='relationship' AND related_company_id IS NOT NULL AND related_company_id<>company_id AND product_id IS NULL AND variant_id IS NULL AND sample_id IS NULL)
 OR (kind='variant' AND related_company_id IS NULL AND product_id IS NOT NULL AND variant_id IS NULL AND sample_id IS NULL)
 OR (kind='offer' AND related_company_id IS NOT NULL AND product_id IS NOT NULL AND variant_id IS NOT NULL AND sample_id IS NULL)
 OR (kind='batch' AND related_company_id IS NULL AND product_id IS NOT NULL AND variant_id IS NOT NULL AND sample_id IS NOT NULL)
 ),
 UNIQUE NULLS NOT DISTINCT(kind,company_id,related_company_id,product_id,variant_id,sample_id,source_id)
);
CREATE INDEX catalogue_assertions_company ON catalogue_assertions(company_id,id DESC);
CREATE INDEX catalogue_assertions_product ON catalogue_assertions(product_id,id DESC);
CREATE TABLE catalogue_decisions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 assertion_id bigint NOT NULL REFERENCES catalogue_assertions,
 reviewer_id bigint NOT NULL REFERENCES accounts,
 stage text NOT NULL CHECK(stage IN ('review','withdraw')),
 outcome text NOT NULL CHECK(outcome IN ('confirmed','insufficient','contradicted','withdrawn')),
 rationale text NOT NULL CHECK(length(trim(rationale)) BETWEEN 30 AND 1500),
 decided_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(assertion_id,stage),
 CHECK((stage='withdraw')=(outcome='withdrawn'))
);
-- Confirmation ceases to be current if the source, product, company or variant is withdrawn.
-- This view is private; it never creates, modifies or merges a public record.
CREATE VIEW current_catalogue_assertions AS
 WITH current_base AS (
 SELECT a.* FROM catalogue_assertions a
 JOIN records c ON c.id=a.company_id AND c.kind='company' AND c.status<>'withdrawn'
 LEFT JOIN records r ON r.id=a.related_company_id
 LEFT JOIN records p ON p.id=a.product_id
 JOIN LATERAL (SELECT outcome FROM catalogue_decisions WHERE assertion_id=a.id ORDER BY id DESC LIMIT 1) d ON d.outcome='confirmed'
 JOIN LATERAL (SELECT outcome FROM source_decisions WHERE observation_id=a.source_id ORDER BY id DESC LIMIT 1) s ON s.outcome='source-confirmed'
 WHERE (a.related_company_id IS NULL OR (r.kind='company' AND r.status<>'withdrawn'))
 AND (a.product_id IS NULL OR (p.kind='product' AND p.parent_id=a.company_id AND p.status<>'withdrawn'))
 )
 SELECT b.* FROM current_base b WHERE b.variant_id IS NULL OR EXISTS(
 SELECT 1 FROM current_base v WHERE v.id=b.variant_id AND v.kind='variant' AND v.product_id=b.product_id AND v.company_id=b.company_id);
