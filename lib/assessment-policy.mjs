import { score, weights } from './scoring.mjs';

// One evidence rule for drafting, approval and public reads. The alias is e.
const evidenceRule = (criterion) => `
  e.status='published' AND e.kind IN ('test','document','research')
  AND (${criterion} <> 'testing' OR e.kind='test')
  AND (${criterion} <> 'documentation' OR e.kind='document')
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(e.evidence) item
              WHERE item->>'status' IN ('independent','issuer-verified'))
  AND (e.kind <> 'test' OR EXISTS (
    SELECT 1 FROM investigation_reports i JOIN samples s ON s.id=i.sample_id
    JOIN records p ON p.id=s.product_id AND p.kind='product' AND p.status='published'
    WHERE i.record_id=e.id AND p.parent_id=e.parent_id
    AND s.private_reference IS NOT NULL AND nullif(trim(s.batch),'') IS NOT NULL
    AND EXISTS (SELECT 1 FROM custody_events ce WHERE ce.sample_id=s.id)))`;

export const eligibleSource = `SELECT e.id FROM visible_records e
  WHERE e.id=$1 AND e.parent_id=$2 AND ${evidenceRule('$3::text')}`;

export const reviewSource = eligibleSource + ` AND NOT EXISTS (
  SELECT 1 FROM record_changes ch JOIN assessments a ON a.id=$4
  WHERE ch.record_id IN (e.id,e.parent_id) AND ch.changed_at>a.created_at)
  FOR SHARE OF e`;

export const sourceDirectory = `SELECT e.id,e.kind,e.title,e.parent_id
  FROM visible_records e WHERE e.parent_id IS NOT NULL
  AND ${evidenceRule("'general'")} ORDER BY e.id DESC`;

// Resolve citations and the rating in one snapshot. Staff identities, sample
// references and previous versions never enter the public result.
export const assessmentSnapshot = `(
  SELECT json_build_object('criteria',a.criteria,'score',a.score,'coverage',a.coverage,
    'published_at',a.published_at,'sources',(
      SELECT json_agg(json_build_object('id',e.id::text,'kind',e.kind,'slug',e.slug,'title',e.title) ORDER BY e.id)
      FROM jsonb_each(a.criteria) entry JOIN visible_records e ON e.id::text=(entry.value->>'evidenceId')
      WHERE e.parent_id=r.id AND ${evidenceRule('entry.key')}
        AND NOT EXISTS (SELECT 1 FROM record_changes ch WHERE ch.record_id=e.id AND ch.changed_at>a.created_at)
    ))
  FROM visible_assessments a WHERE a.company_id=r.id AND r.kind='company'
  AND r.affiliation='No known conflict (reviewed)' AND a.status='published'
  AND a.result_status='rated' AND NOT a.conflicts AND NOT a.safety_concern
  AND jsonb_typeof(a.criteria)='object' AND a.coverage>=80
  AND NOT EXISTS (SELECT 1 FROM reviewer_recusals x WHERE x.company_id=r.id AND x.reviewer_id=a.reviewer_id)
  AND NOT EXISTS (SELECT 1 FROM record_changes ch WHERE ch.record_id=r.id AND ch.changed_at>a.created_at)
)`;

export function currentAssessment(snapshot) {
  if (!snapshot?.criteria || !snapshot.sources?.length) return null;
  const keys = Object.keys(snapshot.criteria);
  if (keys.length !== snapshot.sources.length ||
      keys.some(k => !Object.hasOwn(weights, k))) return null;
  const result = score(snapshot.criteria);
  if (result.status !== 'rated' || result.score !== snapshot.score ||
      result.coverage !== snapshot.coverage ||
      keys.reduce((total, key) => total + weights[key], 0) !== result.coverage)
    return null;
  return snapshot;
}
