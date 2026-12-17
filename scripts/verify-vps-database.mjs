// Read-only production-safe check, run from the checked-out release root.
// No content, URLs, passwords, private rows or fixture creation are logged.
import assert from 'node:assert/strict';
import pg from 'pg';
import { migrationManifest, schemaMatches } from '../lib/schema.mjs';

async function main() {
  if (!process.env.DATABASE_URL) throw Error('DATABASE_URL required');
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000, statement_timeout: 12000 });
  await db.connect();
  try {
    await db.query('BEGIN READ ONLY');
    const { rows: [role] } = await db.query(`SELECT current_database() AS database,
      current_user AS role, rolsuper, rolcreatedb, rolcreaterole, rolreplication, rolbypassrls, rolinherit,
      has_schema_privilege(current_user,'public','CREATE') AS schema_create,
      has_database_privilege(current_user,current_database(),'TEMP') AS temporary,
      pg_has_role(current_user,(SELECT datdba FROM pg_database WHERE datname=current_database()),'MEMBER') AS owner_member,
      EXISTS(SELECT 1 FROM pg_auth_members m WHERE m.member=pg_roles.oid) AS role_member,
      has_table_privilege(current_user,'public.frl_migrations','INSERT,UPDATE,DELETE,TRUNCATE') AS migration_write,
      has_table_privilege(current_user,'public.audit_events','UPDATE,DELETE,TRUNCATE') AS audit_change,
      has_table_privilege(current_user,'public.guide_decisions','UPDATE,DELETE,TRUNCATE') AS decision_change,
      has_table_privilege(current_user,'public.source_observations','UPDATE,DELETE,TRUNCATE') AS observation_change,
      has_table_privilege(current_user,'public.source_decisions','UPDATE,DELETE,TRUNCATE') AS source_decision_change,
      has_table_privilege(current_user,'public.lab_measurements','UPDATE,DELETE,TRUNCATE') AS measurement_change,
      has_table_privilege(current_user,'public.lab_measurement_decisions','UPDATE,DELETE,TRUNCATE') AS measurement_decision_change,
      has_table_privilege(current_user,'public.evidence_files','UPDATE,DELETE,TRUNCATE') AS evidence_file_change,
      has_table_privilege(current_user,'public.evidence_disposals','INSERT,UPDATE,DELETE,TRUNCATE') AS evidence_disposal_change,
      has_table_privilege(current_user,'public.provider_permissions','UPDATE,DELETE,TRUNCATE') AS provider_change,
      has_table_privilege(current_user,'public.provider_permission_decisions','UPDATE,DELETE,TRUNCATE') AS provider_decision_change,
      has_table_privilege(current_user,'public.submission_cases','UPDATE,DELETE,TRUNCATE') AS case_change,
      has_table_privilege(current_user,'public.case_events','UPDATE,DELETE,TRUNCATE') AS case_event_change,
      has_table_privilege(current_user,'public.catalogue_assertions','UPDATE,DELETE,TRUNCATE') AS catalogue_change,
      has_table_privilege(current_user,'public.catalogue_decisions','UPDATE,DELETE,TRUNCATE') AS catalogue_decision_change,
      has_table_privilege(current_user,'public.records','SELECT,INSERT,UPDATE') AS record_access
      FROM pg_roles WHERE rolname=current_user`);
    assert.equal(role.database,'fragrance_review_lab','wrong database');
    const expectedRole=process.env.FRL_RUNTIME_ROLE || 'fragrance_review_lab_app';
    assert.match(expectedRole,/^[a-z_][a-z0-9_]{2,62}$/,'invalid expected runtime role');
    assert.equal(role.role,expectedRole,'wrong runtime role');
    for (const key of ['rolsuper','rolcreatedb','rolcreaterole','rolreplication','rolbypassrls','role_member',
      'schema_create','temporary','owner_member','migration_write','audit_change','decision_change','observation_change','source_decision_change','measurement_change','measurement_decision_change','evidence_file_change','evidence_disposal_change','provider_change','provider_decision_change','case_change','case_event_change','catalogue_change','catalogue_decision_change'])
      assert.equal(role[key],false,'unexpected privilege: '+key);
    const applied = (await db.query('SELECT name,checksum FROM frl_migrations ORDER BY name')).rows;
    assert.ok(schemaMatches(migrationManifest(),applied),'migration manifest mismatch');
    // Verify each current read/write permission individually without editing rows.
    const writes = {
      accounts:['INSERT','UPDATE'], sessions:['INSERT','DELETE'],
      records:['INSERT','UPDATE'], submissions:['INSERT','UPDATE'],
      samples:['INSERT'], custody_events:['INSERT'], audit_events:['INSERT'],
      throttles:['INSERT','UPDATE','DELETE'], assessments:['INSERT','UPDATE'],
      research_tasks:['INSERT','UPDATE'], guide_reviews:['INSERT','UPDATE'],
      account_tokens:['INSERT','UPDATE','DELETE'], record_changes:['INSERT'],
      moderation_checks:['INSERT'], reviewer_recusals:['INSERT'],
      daily_metrics:['INSERT','UPDATE'], investigation_reports:['INSERT'],
      guide_decisions:['INSERT'], source_observations:['INSERT'], source_decisions:['INSERT'], lab_measurements:['INSERT'], lab_measurement_decisions:['INSERT'], evidence_files:['INSERT'], submission_cases:['INSERT'], case_events:['INSERT'], catalogue_assertions:['INSERT'], catalogue_decisions:['INSERT'], current_catalogue_assertions:[], evidence_disposals:[], provider_permissions:['INSERT'], provider_permission_decisions:['INSERT'], current_provider_permissions:[], provider_observation_status:[], frl_migrations:[], visible_records:[], visible_assessments:[]
    };
    for (const [table,permissions] of Object.entries(writes)) {
      for (const permission of ['SELECT',...permissions]) {
        const { rows: [r] } = await db.query('SELECT has_table_privilege(current_user,$1,$2) AS allowed', ['public.'+table,permission]);
        assert.ok(r.allowed,'missing '+permission+' on '+table);
      }
    }
    const { rows: [locks] } = await db.query(`SELECT
      has_column_privilege(current_user,'public.samples','id','UPDATE') AS sample_lock,
      has_column_privilege(current_user,'public.investigation_reports','record_id','UPDATE') AS report_lock,
      has_sequence_privilege(current_user,'public.records_id_seq','USAGE') AS record_sequence`);
    assert.ok(locks.sample_lock && locks.report_lock && locks.record_sequence,'locking or identity permissions missing');
    await db.query('SELECT id FROM visible_records LIMIT 0');
    await db.query('SELECT id FROM visible_assessments LIMIT 0');
    await db.query('ROLLBACK');
    console.log(JSON.stringify({status:'ok',database:role.database,role:role.role,migrations:applied.length,
      checkedRelations:Object.keys(writes).length,restrictedRuntime:true}));
  } finally { await db.end(); }
}
main().catch(e => {
  // Only assertion messages originate from known static check labels.
  console.error(e?.code==='ERR_ASSERTION' ? e.message : 'FRL database verification failed; inspect connection and schema privately.');
  process.exitCode=1;
});
