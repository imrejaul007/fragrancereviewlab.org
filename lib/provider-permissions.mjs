import {numericId} from './evidence-policy.mjs';
const groups={reputation:['Google Maps','Trustpilot'],social:['Instagram','Facebook','LinkedIn','TikTok','YouTube','X']};
export const providerGroups=groups;
const text=(v,min,max,label)=>{if(typeof v!=='string'||v.trim().length<min||v.trim().length>max||v.includes('\0'))throw Error('Invalid '+label);return v.trim()};
const ref=v=>{if(typeof v!=='string'||!(/^[A-Za-z0-9_-]{6,64}$/).test(v))throw Error('Opaque permission reference required');return v};
const day=v=>{if(typeof v!=='string'||!(/^\d{4}-\d{2}-\d{2}$/).test(v)||!Number.isFinite(Date.parse(v))||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)throw Error('Invalid permission date');return v};
export function parseProviderPermission(x){
 const category=x.category,platform=x.platform;
 if(!Object.hasOwn(groups,category)||!groups[category].includes(platform))throw Error('Named provider and matching category required');
 if(!['authorized-api','licensed-export'].includes(x.access))throw Error('Authorized access required');
 const from=day(x.validFrom),until=day(x.retainUntil);
 if(from>until||until<new Date().toISOString().slice(0,10))throw Error('Current or future retention scope required');
 if(x.attested!=='on')throw Error('Written private research retention permission required');
 return {reference:ref(x.permissionRef),company:numericId(x.company),category,platform,access:x.access,profile:text(x.profile,1,160,'exact profile'),from,until,scope:text(x.scope,30,1000,'scope')};
}
async function actor(c,id,role){
 if(!(await c.query('SELECT 1 FROM accounts WHERE id=$1 AND role=$2 AND closed_at IS NULL',[id,role])).rowCount)throw Error('Forbidden');
}
async function lock(c,reference){
 await c.query("SELECT pg_advisory_xact_lock(hashtextextended('provider-permission:'||$1::text,0))",[reference]);
}
export async function proposePermission(c,editor,input){
 const p=parseProviderPermission(input);await actor(c,editor,'editor');
 if(!(await c.query("SELECT 1 FROM records WHERE id=$1 AND kind='company' AND status<>'withdrawn'",[p.company])).rowCount)throw Error('Eligible company required');
 await lock(c,p.reference);
 const {rows:[r]}=await c.query(`INSERT INTO provider_permissions(permission_ref,company_id,category,platform,profile,access,valid_from,retain_until,scope,author_id)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(permission_ref) DO NOTHING RETURNING id`,
 [p.reference,p.company,p.category,p.platform,p.profile,p.access,p.from,p.until,p.scope,editor]);
 if(!r)throw Error('Permission reference already exists');
 await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'provider-permission-proposed',$2)",[editor,'permission:'+r.id]);return r.id;
}
export async function decidePermission(c,reviewer,input){
 const id=numericId(input.permission),outcome=input.outcome,rationale=text(input.rationale,30,1000,'decision rationale');
 if(!['approved','rejected','revoked'].includes(outcome)||input.independent!=='on')throw Error('Independent rights review required');
 await actor(c,reviewer,'reviewer');
 const {rows:[p]}=await c.query('SELECT * FROM provider_permissions WHERE id=$1',[id]);
 if(!p||String(p.author_id)===String(reviewer))throw Error('Separate reviewer required');
 await lock(c,p.permission_ref);
 if((await c.query('SELECT 1 FROM reviewer_recusals WHERE reviewer_id=$1 AND company_id=$2',[reviewer,p.company_id])).rowCount)throw Error('Recusal required');
 const stage=outcome==='revoked'?'revoke':'review';
 const {rowCount}=await c.query(`INSERT INTO provider_permission_decisions(permission_id,reviewer_id,stage,outcome,rationale)
 SELECT $1,$2,$3,$4,$5 WHERE ($3='review' OR EXISTS(SELECT 1 FROM provider_permission_decisions WHERE permission_id=$1 AND stage='review' AND outcome='approved'))
 ON CONFLICT(permission_id,stage) DO NOTHING RETURNING id`,[id,reviewer,stage,outcome,rationale]);
 if(!rowCount)throw Error('No eligible permission decision');
 await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)",[reviewer,'provider-permission-'+outcome,'permission:'+id]);
}
export function hasProviderMetrics(category,details){
 return category==='reputation'?['rating','scale','count'].some(k=>Object.hasOwn(details,k)):category==='social'&&Object.hasOwn(details,'followers');
}
export async function requireCurrentPermission(c,{company,category,observed,details}){
 if(!hasProviderMetrics(category,details))return;
 if(process.env.FRL_EXTERNAL_AGGREGATES_ENABLED!=='true')throw Error('External metrics retention disabled');
 const reference=ref(details.permissionRef);await lock(c,reference);
 const {rowCount}=await c.query(`SELECT 1 FROM current_provider_permissions WHERE permission_ref=$1 AND company_id=$2 AND category=$3
 AND platform=$4 AND profile=$5 AND access=$6 AND $7::date BETWEEN valid_from AND retain_until`,
 [reference,company,category,details.platform,category==='reputation'?details.profile:details.handle,details.access,observed]);
 if(!rowCount)throw Error('Current approved exact provider permission required');
}
