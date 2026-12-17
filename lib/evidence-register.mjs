import { parseObservation, parseDecision } from './evidence-policy.mjs';
import {requireCurrentPermission} from './provider-permissions.mjs';

async function actor(c,id,role){
  const {rowCount}=await c.query('SELECT id FROM accounts WHERE id=$1 AND role=$2 AND closed_at IS NULL',[id,role]);
  if(!rowCount) throw Error('Forbidden');
}
async function subject(c,company,product,allowWithdrawn=false){
  const {rowCount}=await c.query(
    "SELECT id FROM records WHERE id=$1 AND kind='company' AND ($2::boolean OR status<>'withdrawn') FOR SHARE",[company,allowWithdrawn]);
  if(!rowCount) throw Error('Eligible company required');
  if(product){
    const r=await c.query(
      "SELECT id FROM records WHERE id=$1 AND parent_id=$2 AND kind='product' AND ($3::boolean OR status<>'withdrawn') FOR SHARE",[product,company,allowWithdrawn]);
    if(!r.rowCount) throw Error('Product must belong to the selected company');
  }
}
// Caller runs this inside a transaction. An observation is immutable after insertion.
export async function recordObservation(c,author,input){
  const d=parseObservation(input);
  await actor(c,author,'editor');
  await subject(c,d.company,d.product);
  await requireCurrentPermission(c,d);
  if(d.sample){
    const sample=await c.query(
      "SELECT id FROM samples WHERE id=$1 AND product_id=$2 AND acquisition IN ('retail_purchase','wholesale_purchase') AND acquired_on BETWEEN $3::date AND $4::date AND private_reference IS NOT NULL FOR SHARE",
      [d.sample,d.product,d.details.orderDate,d.observed]);
    if(!sample.rowCount) throw Error('Purchased sample must match the product and order dates');
  }
  const {rows:[r]}=await c.query(
    `INSERT INTO source_observations(company_id,product_id,sample_id,category,source_label,source_url,observed_on,proof_ref,summary,limitations,details,author_id)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [d.company,d.product,d.sample,d.category,d.label,d.url,d.observed,d.proof,d.summary,d.limitations,JSON.stringify(d.details),author]);
  await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'source-observed',$2)",[author,'observation:'+r.id]);
  return r.id;
}
// Exactly one initial independent decision, plus an optional withdrawal.
// Unique stage constraint prevents double review even for concurrent requests.
export async function decideObservation(c,reviewer,input){
  const d=parseDecision(input);
  await actor(c,reviewer,'reviewer');
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended('source-observation:'||$1::text,0))",[d.observation]);
  const {rows:[r]}=await c.query('SELECT id,company_id,product_id,author_id,category,observed_on::text AS observed,details FROM source_observations WHERE id=$1',[d.observation]);
  if(!r||String(r.author_id)===String(reviewer)) throw Error('Separate reviewer required');
  if(d.outcome==='source-confirmed')await requireCurrentPermission(c,{company:r.company_id,category:r.category,observed:r.observed,details:r.details});
  const withdrawn=d.outcome==='withdrawn';
  await subject(c,r.company_id,r.product_id,withdrawn);
  if((await c.query('SELECT 1 FROM reviewer_recusals WHERE reviewer_id=$1 AND company_id=$2',[reviewer,r.company_id])).rowCount)
    throw Error('Recusal required');
  const {rowCount}=await c.query(
    `INSERT INTO source_decisions(observation_id,reviewer_id,stage,outcome,rationale)
     SELECT $1,$2,$3,$4,$5
     WHERE ($3='review' OR EXISTS(SELECT 1 FROM source_decisions WHERE observation_id=$1 AND stage='review'))
     ON CONFLICT(observation_id,stage) DO NOTHING RETURNING id`,
    [d.observation,reviewer,withdrawn?'withdraw':'review',d.outcome,d.rationale]);
  if(!rowCount) throw Error('No eligible observation decision');
  await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)",[reviewer,'source-'+d.outcome,'observation:'+d.observation]);
}
