import {parseMeasurement,parseLabDecision} from './lab-policy.mjs';
// Caller holds transaction. Both case and sample are checked under row locks.
export async function addMeasurement(c,author,input){
  const d=parseMeasurement(input);
  const {rows:[target]}=await c.query(`SELECT i.record_id FROM investigation_reports i
    JOIN records r ON r.id=i.record_id AND r.status='draft' AND r.author_id=i.author_id
    JOIN samples s ON s.id=i.sample_id
    JOIN records p ON p.id=s.product_id AND p.kind='product' AND p.status<>'withdrawn'
    JOIN records company ON company.id=p.parent_id AND company.kind='company' AND company.status='published'
    JOIN accounts a ON a.id=i.author_id AND a.role='editor' AND a.closed_at IS NULL
    WHERE i.record_id=$1 AND i.author_id=$2 AND $3::date BETWEEN s.acquired_on AND i.performed_on
    FOR SHARE OF i,r,s,p,company`,[d.report,author,d.date]);
  if(!target)throw Error('An eligible draft investigation and sample dates are required');
  const {rows:[row]}=await c.query(`INSERT INTO lab_measurements(report_id,author_id,metric,method_reference,measured_on,result_kind,measured_value,unit,qualitative_result,uncertainty,detection_limit,replicate_count,instrument,calibration,conditions,controls,limitations,proof_ref)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING id`,
    [d.report,author,d.metric,d.method,d.date,d.kind,d.value,d.unit,d.qualitative,d.uncertainty,d.limit,d.replicates,d.instrument,d.calibration,d.conditions,d.controls,d.limitations,d.proof]);
  await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'measurement-added',$2)",[author,'measurement:'+row.id]);
  return row.id;
}
export async function reviewMeasurement(c,reviewer,input){
  const d=parseLabDecision(input),withdraw=d.outcome==='withdrawn';
  const {rows:[target]}=await c.query(`SELECT m.id,r.status AS report_status FROM lab_measurements m
    JOIN investigation_reports i ON i.record_id=m.report_id
    JOIN records r ON r.id=i.record_id
    JOIN samples s ON s.id=i.sample_id
    JOIN records p ON p.id=s.product_id
    JOIN records company ON company.id=p.parent_id AND company.kind='company'
    JOIN accounts a ON a.id=$2 AND a.role='reviewer' AND a.closed_at IS NULL
    WHERE m.id=$1 AND m.author_id<>$2 AND i.author_id<>$2 AND s.custodian_id<>$2
      AND ($3::boolean OR (r.status='draft' AND p.status<>'withdrawn' AND company.status='published'))
      AND NOT EXISTS (SELECT 1 FROM custody_events ce WHERE ce.sample_id=s.id AND ce.actor_id=$2)
      AND NOT EXISTS (SELECT 1 FROM reviewer_recusals x WHERE x.company_id=company.id AND x.reviewer_id=$2)
    FOR SHARE OF i,r,s,p,company`,[d.measurement,reviewer,withdraw]);
  if(!target)throw Error('Independent eligible reviewer required');
  if(withdraw&&target.report_status==='published')throw Error('Withdraw the published report through editorial decisions first');
  const {rowCount}=await c.query(`INSERT INTO lab_measurement_decisions(measurement_id,reviewer_id,stage,outcome,rationale)
    SELECT $1,$2,$3,$4,$5
    WHERE ($3='review' OR EXISTS(SELECT 1 FROM lab_measurement_decisions WHERE measurement_id=$1 AND stage='review'))
    ON CONFLICT(measurement_id,stage) DO NOTHING RETURNING id`,
    [d.measurement,reviewer,withdraw?'withdraw':'review',d.outcome,d.rationale]);
  if(!rowCount)throw Error('Decision already exists or initial review missing');
  await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)",[reviewer,'measurement-'+d.outcome,'measurement:'+d.measurement]);
}
