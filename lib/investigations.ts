import type { PoolClient } from 'pg';

export type Investigation = {
  record: string;
  sample: string;
  sku: string;
  provider: string;
  method: string;
  observations: string;
  limitations: string;
  funding: string;
  date: string;
};
export async function attachReport(
  c: PoolClient,
  author: string,
  data: Investigation,
) {
  const {
    record,
    sample,
    sku,
    provider,
    method,
    observations,
    limitations,
    funding,
    date,
  } = data;
  // One attachment per draft. Only its author can add a report.
  const result = await c.query(
    `INSERT INTO investigation_reports(record_id,sample_id,author_id,sku,provider,method,observations,limitations,funding,performed_on)
     SELECT r.id,s.id,$3,$4,$5,$6,$7,$8,$9,$10::date
     FROM records r JOIN samples s ON s.id=$2
     JOIN records p ON p.id=s.product_id AND p.kind='product'
     JOIN records company ON company.id=p.parent_id AND company.kind='company' AND company.status='published'
     WHERE r.id=$1 AND r.author_id=$3 AND r.status='draft'
       AND (r.kind='product' AND r.id=p.id OR r.kind='test' AND r.parent_id=p.parent_id AND p.status='published')
       AND s.private_reference IS NOT NULL AND nullif(trim(s.batch),'') IS NOT NULL
       AND $10::date BETWEEN s.acquired_on AND CURRENT_DATE
       AND EXISTS (SELECT 1 FROM custody_events ce WHERE ce.sample_id=s.id)
     ON CONFLICT DO NOTHING RETURNING record_id`,
    [
      record,
      sample,
      author,
      sku,
      provider,
      method,
      observations,
      limitations,
      funding,
      date,
    ],
  );
  if (!result.rowCount) return false;
  await c.query(
    "INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'attach-report',$2)",
    [author, 'record:' + record],
  );
  return true;
}
export async function verifyReport(
  c: PoolClient,
  record: string,
  reviewer: string,
) {
  const result = await c.query(
    `SELECT i.record_id FROM investigation_reports i
     JOIN records r ON r.id=i.record_id AND r.author_id=i.author_id
     JOIN samples s ON s.id=i.sample_id
     JOIN records p ON p.id=s.product_id AND p.kind='product'
     JOIN records company ON company.id=p.parent_id AND company.kind='company' AND company.status='published'
     WHERE r.id=$1 AND r.status='draft' AND i.author_id<>$2 AND s.custodian_id<>$2
       AND (r.kind='product' AND r.id=p.id OR r.kind='test' AND r.parent_id=company.id AND p.status='published')
       AND s.private_reference IS NOT NULL AND nullif(trim(s.batch),'') IS NOT NULL
       AND EXISTS (SELECT 1 FROM custody_events WHERE sample_id=s.id)
       AND NOT EXISTS (SELECT 1 FROM custody_events WHERE sample_id=s.id AND actor_id=$2)
     FOR SHARE OF i,s,p,company`,
    [record, reviewer],
  );
  if (!result.rowCount)
    throw Error('An eligible sample and separate reviewer are required.');
  const pending = await c.query(`SELECT 1 FROM lab_measurements m WHERE m.report_id=$1 AND coalesce((SELECT d.outcome FROM lab_measurement_decisions d WHERE d.measurement_id=m.id ORDER BY d.id DESC LIMIT 1),'pending')<>'source-confirmed' LIMIT 1`,[record]);
  if(pending.rowCount) throw Error('All attached measurements must have a current independent source confirmation.');
}
