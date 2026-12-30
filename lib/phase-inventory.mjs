// Fixed, private aggregate queries. A row count is never a publication decision.
const plan = [
 ['Infrastructure','frl_migrations','Verify database ownership, runtime grants and TLS.'],
 ['Governance','accounts reviewer_recusals','Verify operator, funding, conflicts and independent reviewers.'],
 ['Entity discovery','research_tasks source_observations','Match companies, branches and legal identities to sources.'],
 ['Catalogue','catalogue_assertions catalogue_decisions','Validate product variants, batches and supplier relationships.'],
 ['Procurement','samples custody_events','Check independent purchases, receipts and chain of custody.'],
 ['Documents','evidence_files evidence_disposals','Confirm document scope, issuer, retention and access controls.'],
 ['Testing','lab_measurements lab_measurement_decisions','Check laboratory competence, methods, controls and uncertainty.'],
 ['Claims and service','source_observations source_decisions','Compare dated claims and service evidence with responses.'],
 ['External reputation','provider_permissions provider_permission_decisions','Verify provider rights, expiry and profile identity.'],
 ['Reporting and scoring','investigation_reports assessments','Review evidence, conflicts and publication eligibility.'],
 ['Community','submissions moderation_checks','Verify consent, mail delivery, moderation and account closure.'],
 ['Disputes','submission_cases case_events','Review outstanding cases, appeals and independent resolutions.'],
 ['Distribution','records record_changes','Exercise public API, widgets, MCP clients and withdrawals.'],
 ['International education','guide_reviews guide_decisions','Verify current guide revisions and native-language approvals.'],
 ['Release and monitoring','daily_metrics audit_events','Rehearse restoration and verify monitoring and consent.'],
];
export async function phaseInventory(client,names) {
 const counts={};
 for(const table of new Set(plan.flatMap(([,list])=>list.split(' ')))){
   if(!names.has(table))continue;
   const result=await client.query('SELECT count(*)::text AS n FROM public.'+table);
   counts[table]=result.rows[0].n;
 }
 const phases=plan.map(([name,list,verify],phase)=>{
   const tables=list.split(' ');
   const missing=tables.filter(t=>!(t in counts));
   const empty=tables.filter(t=>counts[t]==='0');
   return {phase,name,tables,missing,empty,verify};
 });
 return {counts,phases};
}
