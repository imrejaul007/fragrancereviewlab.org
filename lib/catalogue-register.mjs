import {numericId} from './evidence-policy.mjs';
const field=(key,label,max=160,choices=[])=>({key,label,max,choices});
export const kinds={
 relationship:{title:'Company relationship / trading identity',fields:[
  field('relation','Relationship of primary company to related company',50,['brand-operated-by','subsidiary-of','branch-of','manufacturer-for','distributor-for','retailer-for','trading-alias-of','other']),
  field('scope','Exact legal / commercial scope',600)]},
 variant:{title:'Product SKU / size / grade variant',fields:[
  field('sku','Maker or seller SKU as observed (state unlisted if absent)'),
  field('grade','Stated grade, formulation or version'),
  field('size','Pack quantity'),field('unit','Quantity unit',20,['ml','l','g','kg','piece','set','other']),
  field('label','Label, packaging or version identifier'),field('market','Market or distribution scope')]},
 offer:{title:'Observed seller offer for confirmed SKU',fields:[
  field('sellerSku','Seller SKU or dated listing reference'),field('channel','Sale channel',40,['retail-web','retail-store','wholesale','marketplace','other']),
  field('price','Listed total price (no inferred taxes)'),field('currency','Currency (three letters)',3),
  field('quantity','Offered quantity'),field('unit','Quantity unit',20,['ml','l','g','kg','piece','set','other']),field('terms','Offer scope, MOQ and known shipping/tax terms',600)]},
 batch:{title:'Acquired sample / batch for confirmed SKU',fields:[
  field('batch','Observed batch / lot exactly as registered'),
  field('condition','Label, received condition and known expiry scope',600)]}
};
function str(v,min,max,label){
 if(typeof v!=='string'||v.trim().length<min||v.trim().length>max||v.includes('\0'))throw Error('Invalid '+label);
 return v.trim();
}
const decimal=(v,positive)=>/^\d{1,10}(\.\d{1,4})?$/.test(v)&&Number.isFinite(Number(v))&&(!positive||Number(v)>0);
const optionalId=v=>typeof v==='string'&&v.trim()?numericId(v.trim()):null;
export function parseAssertion(input){
 const kind=input.kind;
 if(!Object.hasOwn(kinds,kind))throw Error('Invalid assertion kind');
 const company=numericId(input.company),related=optionalId(input.related),product=optionalId(input.product),variant=optionalId(input.variant),sample=optionalId(input.sample),source=numericId(input.source);
 const valid=kind==='relationship'?related&&related!==company&&!product&&!variant&&!sample:
 kind==='variant'?product&&!related&&!variant&&!sample:
 kind==='offer'?product&&related&&variant&&!sample:
 product&&variant&&sample&&!related;
 if(!valid)throw Error('Invalid assertion references');
 const details={};
 for(const f of kinds[kind].fields){
  const v=str(input[f.key],1,f.max,f.key);
  if(f.choices.length&&!f.choices.includes(v))throw Error('Invalid '+f.key);
  details[f.key]=v;
 }
 if(kind==='variant'&&!decimal(details.size,true))throw Error('Invalid size');
 if(kind==='offer'&&(!decimal(details.price,false)||!decimal(details.quantity,true)||!/^[A-Z]{3}$/.test(details.currency)))throw Error('Invalid offer values');
 return {kind,company,related,product,variant,sample,source,details,limitations:str(input.limitations,20,1000,'limitations')};
}
async function actor(c,id,role){
 if(!(await c.query('SELECT id FROM accounts WHERE id=$1 AND role=$2 AND closed_at IS NULL',[id,role])).rowCount)throw Error('Forbidden');
}
async function companies(c,d,withdraw=false){
 const {rows}=await c.query("SELECT id,kind,status,parent_id FROM records WHERE id=ANY($1::bigint[])",[[d.company,d.related,d.product].filter(Boolean)]);
 const find=id=>rows.find(r=>String(r.id)===String(id));
 for(const id of [d.company,d.related].filter(Boolean)){
  const r=find(id);if(!r||r.kind!=='company'||(!withdraw&&r.status==='withdrawn'))throw Error('Company unavailable');
 }
 if(d.product){
  const r=find(d.product);if(!r||r.kind!=='product'||String(r.parent_id)!==String(d.company)||(!withdraw&&r.status==='withdrawn'))throw Error('Product must match primary company');
 }
}
async function source(c,d,requireConfirmed=false){
 await c.query("SELECT pg_advisory_xact_lock(hashtextextended('source-observation:'||$1::text,0))",[d.source]);
 const {rows:[s]}=await c.query("SELECT o.*, (SELECT outcome FROM source_decisions WHERE observation_id=o.id ORDER BY id DESC LIMIT 1) AS current_outcome FROM source_observations o WHERE o.id=$1",[d.source]);
 if(!s)throw Error('Source unavailable');
 const expectedCompany=d.kind==='offer'?d.related:d.company;
 const allowed=d.kind==='relationship'?['identity','listing']:d.kind==='variant'?['listing','document']:d.kind==='offer'?['listing','procurement']:['procurement','document'];
 if(String(s.company_id)!==String(expectedCompany)||!allowed.includes(s.category))throw Error('Source must match assertion subject and kind');
 if((s.product_id&&String(s.product_id)!==String(d.product))|| (d.kind==='variant'&&String(s.product_id)!==String(d.product)) || (d.kind==='batch'&&String(s.product_id)!==String(d.product)))throw Error('Source product mismatch');
 if(d.kind==='batch'&&s.category==='procurement'&&String(s.sample_id)!==String(d.sample))throw Error('Source sample mismatch');
 if(requireConfirmed&&s.current_outcome!=='source-confirmed')throw Error('Current independently confirmed source required');
 return s;
}
async function dependencies(c,d){
 if(d.variant){
  const {rowCount}=await c.query("SELECT id FROM current_catalogue_assertions WHERE id=$1 AND kind='variant' AND product_id=$2 AND company_id=$3",[d.variant,d.product,d.company]);
  if(!rowCount)throw Error('Current confirmed matching variant required');
 }
 if(d.sample){
  const {rowCount}=await c.query("SELECT id FROM samples WHERE id=$1 AND product_id=$2 AND batch=$3 AND private_reference IS NOT NULL",[d.sample,d.product,d.details.batch]);
  if(!rowCount)throw Error('Batch must match registered sample and proof');
 }
}
export async function recordAssertion(c,editor,input){
 const d=parseAssertion(input);await actor(c,editor,'editor');await companies(c,d);await source(c,d);await dependencies(c,d);
 const {rows:[r]}=await c.query(`INSERT INTO catalogue_assertions(kind,company_id,related_company_id,product_id,variant_id,sample_id,source_id,details,limitations,author_id)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT DO NOTHING RETURNING id`,[d.kind,d.company,d.related,d.product,d.variant,d.sample,d.source,JSON.stringify(d.details),d.limitations,editor]);
 if(!r)throw Error('Duplicate assertion for source and subject');
 await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'catalogue-observed',$2)",[editor,'catalogue:'+r.id]);return r.id;
}
export async function decideAssertion(c,reviewer,input){
 const id=numericId(input.assertion),outcome=input.outcome,rationale=str(input.rationale,30,1500,'rationale');
 if(!['confirmed','insufficient','contradicted','withdrawn'].includes(outcome)||input.independent!=='on')throw Error('Independent review required');
 await actor(c,reviewer,'reviewer');await c.query("SELECT pg_advisory_xact_lock(hashtextextended('catalogue-assertion:'||$1::text,0))",[id]);
 const {rows:[r]}=await c.query('SELECT * FROM catalogue_assertions WHERE id=$1',[id]);
 if(!r||String(r.author_id)===String(reviewer))throw Error('Separate reviewer required');
 const d={kind:r.kind,company:r.company_id,related:r.related_company_id,product:r.product_id,variant:r.variant_id,sample:r.sample_id,source:r.source_id,details:r.details};
 const withdraw=outcome==='withdrawn';await companies(c,d,withdraw);
 if((await c.query("SELECT 1 FROM reviewer_recusals WHERE reviewer_id=$1 AND company_id=ANY($2::bigint[])",[reviewer,[d.company,d.related].filter(Boolean)])).rowCount)throw Error('Recusal required');
 const s=await source(c,d,outcome==='confirmed');
 if(String(s.author_id)===String(reviewer))throw Error('Source author cannot decide');
 if(outcome==='confirmed')await dependencies(c,d);
 const {rowCount}=await c.query(`INSERT INTO catalogue_decisions(assertion_id,reviewer_id,stage,outcome,rationale)
 SELECT $1,$2,$3,$4,$5 WHERE ($3='review' OR EXISTS(SELECT 1 FROM catalogue_decisions WHERE assertion_id=$1 AND stage='review'))
 ON CONFLICT(assertion_id,stage) DO NOTHING RETURNING id`,[id,reviewer,withdraw?'withdraw':'review',outcome,rationale]);
 if(!rowCount)throw Error('No eligible assertion decision');
 await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)",[reviewer,'catalogue-'+outcome,'catalogue:'+id]);
}
