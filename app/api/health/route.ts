import { checkRelease } from '../../../lib/release.mjs';
import { query } from '../../../lib/db';
import { outageHeaders, siteOrigin } from '../../../lib/site.mjs';
import { migrationManifest, schemaMatches } from '../../../lib/schema.mjs';

export const dynamic = 'force-dynamic';
let expected: ReturnType<typeof migrationManifest> | undefined;
export async function GET() {
  try {
    const revision = checkRelease(siteOrigin, process.env.FRL_COMPILED_ORIGIN,
      process.env.FRL_COMPILED_SHA, process.env.FRL_RELEASE_SHA);
    expected ??= migrationManifest();
    const applied = await query(
      'SELECT name,checksum FROM frl_migrations ORDER BY name',
    );
    if (!schemaMatches(expected, applied)) throw Error('Migration mismatch');
    // Validate critical columns even when the database has no published data.
    await query(`SELECT r.author_credit,c.previous_summary,g.digest,a.verified_at,s.share_text,i.sample_id,t.score,o.proof_ref,d.outcome,l.measured_value,ld.outcome,ef.sha256,sc.case_kind,ce.status,ca.details,cd.outcome,cv.kind,ed.file_id,pp.permission_ref,pd.outcome,cp.id,ps.permission_current
     FROM visible_records r, record_changes c, guide_reviews g, accounts a, submissions s, investigation_reports i, assessments t, source_observations o, source_decisions d, lab_measurements l, lab_measurement_decisions ld,evidence_files ef,submission_cases sc,case_events ce,catalogue_assertions ca,catalogue_decisions cd,current_catalogue_assertions cv,evidence_disposals ed,provider_permissions pp,provider_permission_decisions pd,current_provider_permissions cp,provider_observation_status ps LIMIT 0`);
    return Response.json(
      { status: 'ok', ...(revision ? { revision } : {}) },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return Response.json(
      { status: 'unavailable' },
      { status: 503, headers: outageHeaders },
    );
  }
}
