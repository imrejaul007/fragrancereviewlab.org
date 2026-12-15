-- Keep editorial decisions intact while suppressing dependent findings.
CREATE VIEW visible_records AS
SELECT r.* FROM records r
WHERE r.status='published'
  AND (r.parent_id IS NULL OR EXISTS (
    SELECT 1 FROM records company WHERE company.id=r.parent_id
      AND company.kind='company' AND company.status='published'))
  AND NOT EXISTS (
    SELECT 1 FROM investigation_reports i
    JOIN samples s ON s.id=i.sample_id
    JOIN records p ON p.id=s.product_id
    WHERE i.record_id=r.id AND (p.status<>'published' OR p.kind<>'product'
      OR p.parent_id IS DISTINCT FROM r.parent_id
      OR (r.kind='product' AND p.id<>r.id)));

CREATE VIEW visible_assessments AS
SELECT a.* FROM assessments a
JOIN visible_records company ON company.id=a.company_id AND company.kind='company'
WHERE a.status='published' AND a.result_status='rated'
  AND a.coverage>=80 AND a.score IS NOT NULL AND NOT a.conflicts AND NOT a.safety_concern
  AND a.criteria ?& ARRAY['testing','documentation','identity']
  AND (SELECT count(*)=count(DISTINCT value->>'evidenceId') FROM jsonb_each(a.criteria))
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_each(a.criteria) criterion
    WHERE NOT EXISTS (
      SELECT 1 FROM visible_records e
      WHERE e.id=CASE WHEN criterion.value->>'evidenceId' ~ '^[1-9][0-9]{0,17}$'
        THEN (criterion.value->>'evidenceId')::bigint END
      AND criterion.value->'verified'='true'::jsonb
      AND length(trim(criterion.value->>'rationale'))>=30
      AND e.parent_id=a.company_id AND e.kind IN ('test','research','document')
    )
  );
