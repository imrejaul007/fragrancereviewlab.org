import {createHash} from 'node:crypto';
export const roles=['manufacturer','fragrance-house','distributor','wholesaler','retailer','reseller','laboratory','equipment-supplier','packaging-supplier','other','unresolved'];
const normalize=v=>v.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const host=v=>v?new URL(v).hostname.toLowerCase().replace(/^www\./,''):'';
function value(row,key,min,max){
  const raw=row[key]??'';
  if(typeof raw!=='string'||raw.trim().length<min||raw.trim().length>max||raw.includes('\0')) throw Error('Invalid '+key);
  return raw.trim();
}
function publicUrl(v){
  const u=new URL(v);
  if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||u.href.length>1000) throw Error('Public HTTPS source required');
  for(const key of u.searchParams.keys()) if(/token|secret|credential|password|signature|auth|api.?key/i.test(key)) throw Error('No protected links');
  return u.href;
}
// Staff-supplied source-backed candidates only, never public ratings.
export function parseLeads(raw,allowedCountries,staticLeads=[],today=new Date().toISOString().slice(0,10)){
  if(typeof raw!=='string'||raw.length>100000) throw Error('Batch too large');
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||!rows.length||rows.length>50) throw Error('1–50 candidates required');
  const permitted=new Set(allowedCountries);
  const keys=new Set(['name','country','role','website','source','observed','scope','registration']);
  return rows.map(row=>{
    if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!keys.has(k))) throw Error('Unexpected lead fields');
    const name=value(row,'name',2,180),country=value(row,'country',2,2).toUpperCase(),
      role=value(row,'role',1,40),scope=value(row,'scope',30,1000),
      observed=value(row,'observed',10,10),registration=value(row,'registration',0,160),
      url=value(row,'website',0,1000);
    if(!permitted.has(country)||!roles.includes(role)) throw Error('Unknown country or role');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(observed)) throw Error('Invalid observed date');
    const date=new Date(observed+'T00:00:00Z');
    if(!Number.isFinite(date.valueOf())||date.toISOString().slice(0,10)!==observed||observed>today) throw Error('Invalid observed date');
    const website=url?publicUrl(url):null,source=publicUrl(value(row,'source',10,1000));
    const canonical=normalize(name);
    if(!canonical) throw Error('Invalid name');
    // Exact candidate key; do not collapse similar names or shared brand domains.
    // A possible alias/branch match is still a human identity-resolution task.
    const base=staticLeads.find(l=>canonical===normalize(l.name)&&
      host(website)===host(l.website)&&(!l.country||l.country===country));
    const key=base?.key??'import-'+createHash('sha256').update(JSON.stringify([country,canonical,host(website)])).digest('hex');
    return {name,country,role,website,source,observed,scope,registration,key};
  });
}
export async function enqueueLeads(c,author,rows){
  if(!(await c.query("SELECT id FROM accounts WHERE id=$1 AND role='editor' AND closed_at IS NULL",[author])).rowCount)
    throw Error('Editor required');
  let inserted=0;
  for(const l of rows){
    const notes=[
      'Unassessed candidate. Source listing is not verified identity, quality or safety.',
      'Candidate supply role: '+l.role,
      'Website: '+(l.website??'Not established'),
      'Registration reference: '+(l.registration||'Not established'),
      'Observed: '+l.observed,
      'Scope: '+l.scope,
      'Confirm legal entity, aliases, ownership, country, business role, conflicts, evidence and right of reply.'
    ].join('\n');
    const result=await c.query(
      "INSERT INTO research_tasks(kind,title,country,source_url,notes,created_by,lead_key) VALUES('company',$1,$2,$3,$4,$5,$6) ON CONFLICT(lead_key) WHERE lead_key IS NOT NULL DO NOTHING RETURNING id",
      [l.name,l.country,l.source,notes,author,l.key]);
    if(result.rowCount){
      inserted++;
      await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'lead-imported',$2)",[author,'task:'+result.rows[0].id]);
    }
  }
  return {inserted,duplicates:rows.length-inserted};
}
