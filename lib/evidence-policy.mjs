// Private evidence intake. Source observations never represent final findings.
const field = (key, label, type='text', choices=[], required=true, max=160) =>
  ({key,label,type,choices,required,max});
export const categories = {
  identity: {title:'Company identity and trading role',fields:[
    field('legalName','Legal entity name'),field('registry','Register or authority'),
    field('registration','Registration reference','text',[],false),
    field('jurisdiction','Registration jurisdiction'),
    field('role','Observed supply role','choice',['manufacturer','fragrance-house','distributor','wholesaler','retailer','reseller','laboratory','other','unresolved'])]},
  procurement: {title:'Purchased sample and transaction',fields:[
    field('sample','Registered purchased sample ID','id'),
    field('channel','Seller channel','choice',['retail-store','retail-web','wholesale','marketplace','other']),
    field('orderDate','Order date','date'),
    field('quantity','Purchased quantity','decimal'),
    field('unit','Quantity unit','choice',['ml','l','g','kg','piece','set','other']),
    field('cost','Amount actually paid (total, without inferred taxes)','decimal'),
    field('currency','Currency (3-letter code)'),
    field('condition','Received condition / packaging','text',[],true,500)]},
  document: {title:'Technical document and issuer',fields:[
    field('documentType','Document type','choice',['IFRA','SDS','COA','TDS','allergen','origin','laboratory-report','registration','other']),
    field('issuer','Named issuer'),field('reference','Document reference or version'),
    field('batch','Batch or scope (state if not applicable)'),
    field('issued','Issue date','date',[],false),
    field('expires','Expiry date, if explicit','date',[],false),
    field('verification','Issuer verification method','choice',['not-checked','issuer-contact','issuer-portal','signature-check','other']),
    field('sha256','SHA-256 of retained file, if calculated','hash',[],false)]},
  listing: {title:'Product listing or advertised claim',fields:[
    field('topic','Claim category','choice',['identity','origin','composition','concentration','application','performance','safety','price','availability','shipping','returns','other']),
    field('claim','Claim as observed or paraphrased','text',[],true,600),
    field('comparison','What evidence was inspected / compared','text',[],true,600)]},
  reputation: {title:'External review platform observation',fields:[
    field('platform','Platform','choice',['Google Maps','Trustpilot','other']),
    field('profile','Exact profile, branch or seller being observed'),
    field('access','Evidence access method','choice',['manual-public-observation','authorized-api','licensed-export']),
    field('permissionRef','Opaque retention license reference (required for any stored aggregate)','text',[],false,64),
    field('scale','Rating scale maximum','choice',['5','10','100'],false),
    field('rating','Displayed aggregate rating, if available','decimal',[],false),
    field('count','Displayed review count, if available','integer',[],false)]},
  social: {title:'Social media account and credibility',fields:[
    field('platform','Platform','choice',['Instagram','Facebook','LinkedIn','TikTok','YouTube','X','other']),
    field('handle','Business handle or account label'),
    field('ownership','Account relationship','choice',['unresolved','linked-by-brand','confirmed-by-operator','conflicting']),
    field('topic','Observation topic','choice',['identity','claim','disclosure','engagement','customer-service','other']),
    field('access','Permitted access method for numeric metrics','choice',['manual-public-observation','authorized-api','licensed-export'],false),
    field('permissionRef','Opaque retention permission (required for stored metrics)','text',[],false,64),
    field('followers','Follower count (only with approved retention permission)','integer',[],false)]},
  service: {title:'Service, fulfillment or after-sales evidence',fields:[
    field('topic','Service type','choice',['quotation','delivery','support','returns','refund','complaint','other']),
    field('channel','Observed communication or purchase channel'),
    field('expectation','Stated expectation','text',[],true,600),
    field('experience','Documented experience','text',[],true,600)]}
};
function failure(label) { throw Error('Invalid or missing '+label); }
function string(input,key,min,max){
  const raw=input[key] ?? '';
  if(typeof raw!=='string') failure(key);
  const v=raw.trim();
  if(v.length<min||v.length>max||v.includes('\0')) failure(key);
  return v;
}
export function numericId(v){
  if(typeof v!=='string'||!/^[1-9]\d{0,17}$/.test(v)) failure('record ID');
  return v;
}
function date(v,today,allowFuture=false){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v)) failure('date');
  const d=new Date(v+'T00:00:00Z');
  if(!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==v||(!allowFuture&&v>today)) failure('date');
  return v;
}
function publicUrl(v){
  try {
    const u=new URL(v);
    if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||u.href.length>1000) failure('public source URL');
    for(const k of u.searchParams.keys()) if(/token|secret|signature|credential|password|auth|api.?key/i.test(k)) failure('public source URL');
    return u.href;
  } catch { failure('public source URL'); }
}
export function parseObservation(input,today=new Date().toISOString().slice(0,10),allowAggregates=process.env.FRL_EXTERNAL_AGGREGATES_ENABLED==='true'){
  const category=string(input,'category',1,30);
  if(!Object.hasOwn(categories,category)) failure('category');
  const spec=categories[category];
  const company=numericId(string(input,'company',1,18));
  const productRaw=string(input,'product',0,18);
  const product=productRaw?numericId(productRaw):null;
  const observed=date(string(input,'observed',10,10),today);
  const label=string(input,'label',2,160);
  const rawUrl=string(input,'url',0,1000);
  const url=rawUrl?publicUrl(rawUrl):null;
  if(['identity','listing','reputation','social'].includes(category)&&!url) failure('public source URL');
  const proof=string(input,'proof',6,64);
  if(!/^[A-Za-z0-9_-]{6,64}$/.test(proof)) failure('opaque case reference');
  const summary=string(input,'summary',20,2000), limitations=string(input,'limitations',15,1000);
  const details={};
  for(const f of spec.fields){
    const v=string(input,f.key,f.required?1:0,f.max);
    if(!v) continue;
    if(f.type==='choice'&&!f.choices.includes(v)) failure(f.label);
    if(f.type==='id') numericId(v);
    if(f.type==='date') date(v,today,f.key==='expires');
    if(f.type==='hash'&&!/^[a-f0-9]{64}$/i.test(v)) failure(f.label);
    if(f.type==='decimal'||f.type==='integer'){
      const shape=f.type==='decimal'?/^\d{1,10}(\.\d{1,4})?$/:/^\d{1,10}$/;
      if(!shape.test(v)||!Number.isFinite(Number(v))) failure(f.label);
      details[f.key]=f.type==='integer'?Number(v):v;
    }else details[f.key]=f.type==='hash'?v.toLowerCase():v;
  }
  if(category==='procurement'){
    if(!product||!details.sample||details.orderDate>observed||Number(details.quantity)<=0||
      !/^[A-Z]{3}$/.test(details.currency)) failure('procurement details');
  }
  if(category==='document'){
    if(details.issued&&details.issued>observed||details.issued&&details.expires&&details.expires<details.issued) failure('document dates');
  }
  if(category==='reputation'){
    if(input.permissionChecked!=='on') failure('source permission check');
    details.permissionChecked=true;
    const aggregates=['scale','rating','count'].some(key=>Object.hasOwn(details,key));
    if(details.permissionRef&&!/^[A-Za-z0-9_-]{6,64}$/.test(details.permissionRef)) failure('opaque retention license reference');
    if(aggregates&&(!allowAggregates||details.access==='manual-public-observation'||!details.permissionRef))
      failure('explicit licensed aggregate retention');
    if(details.rating!==undefined&&(!details.scale||Number(details.rating)>Number(details.scale)||details.count===0)) failure('rating/count/scale');
    if(details.scale&&!Object.hasOwn(details,'rating')) failure('rating scale without rating');
  }
  if(category==='social'&&Object.hasOwn(details,'followers')){
    if(input.permissionChecked!=='on'||!allowAggregates||!['authorized-api','licensed-export'].includes(details.access)||!details.permissionRef||!(/^[A-Za-z0-9_-]{6,64}$/).test(details.permissionRef))failure('explicit licensed social metric retention');
    details.permissionChecked=true;
  }
  return {company,product,sample:category==='procurement'?details.sample:null,category,label,url,observed,proof,summary,limitations,details};
}

export const reviewOutcomes=['source-confirmed','source-discrepancy','insufficient','withdrawn'];
export function parseDecision(input){
  const observation=numericId(string(input,'observation',1,18));
  const outcome=string(input,'outcome',1,30);
  const rationale=string(input,'rationale',30,2000);
  if(!reviewOutcomes.includes(outcome)||input.independent!=='on') failure('independent review decision');
  return {observation,outcome,rationale};
}
