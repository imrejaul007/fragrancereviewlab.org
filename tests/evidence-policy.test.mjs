import test from 'node:test';
import assert from 'node:assert/strict';
import {parseObservation,parseDecision} from '../lib/evidence-policy.mjs';

const base={company:'1',product:'2',observed:'2025-02-01',category:'reputation',label:'Source listing',
  url:'https://example.org/profile',proof:'CASE_001',summary:'Recorded aggregate on the identified profile.',
  limitations:'Aggregate does not establish quality.',platform:'Trustpilot',profile:'Exact branch',
  access:'authorized-api',permissionRef:'LICENSE_FIXTURE',permissionChecked:'on',scale:'5',rating:'4.1',count:'123'};
const parse=(v={},licensed=true)=>parseObservation({...base,...v},'2025-02-02',licensed);
test('external aggregate preserves source and scope; missing rating is not fabricated',()=>{
  const d=parse();
  assert.equal(d.details.rating,'4.1');
  assert.equal(d.details.count,123);
  assert.equal(d.details.scale,'5');
  const missing=parse({rating:'',scale:'',count:'',access:'manual-public-observation',permissionRef:''},false);
  assert.equal(missing.details.rating,undefined);
  assert.equal(missing.details.count,undefined);
  assert.equal(missing.details.scale,undefined);
});
test('retention denied by default; API access does not imply license',()=>{
  assert.throws(()=>parse({},false),/licensed aggregate retention/);
  assert.throws(()=>parse({access:'manual-public-observation'}),/licensed aggregate retention/);
  assert.throws(()=>parse({permissionRef:''}),/licensed aggregate retention/);
  assert.throws(()=>parse({permissionRef:'https://example.org/license'}),/opaque retention/);
  assert.throws(()=>parse({permissionChecked:''}),/source permission check/);
  const link=parse({rating:'',scale:'',count:'',permissionRef:'',access:'manual-public-observation'},false);
  assert.equal(link.details.profile,'Exact branch');
  assert.equal(link.details.rating,undefined);
});
test('invalid dates, ratings, nonpublic URLs and malformed references rejected',()=>{
  for(const data of [{observed:'2025-02-30'},{observed:'2025-03-01'},{company:'0'},{rating:'5.1'},
    {count:'0'},{count:'-1'},{rating:'4.1',scale:''},{count:'1.2'},{url:'http://example.org'},
    {url:'https://user:pass@example.org/profile'},{url:'https://example.org/?token=secret'},
    {url:''},{proof:'https://example.org/private'},{category:'unknown'}])
    assert.throws(()=>parse(data));
});
test('procurement is scoped to purchased sample; document dates checked',()=>{
  const prep={...base,category:'procurement',sample:'3',channel:'retail-web',orderDate:'2025-01-29',quantity:'100',
    unit:'ml',cost:'25.00',currency:'USD',condition:'Sealed and intact',url:''};
  assert.equal(parseObservation(prep,'2025-02-02').details.cost,'25.00');
  assert.throws(()=>parseObservation({...prep,product:''}));
  assert.throws(()=>parseObservation({...prep,quantity:'0'}));
  assert.throws(()=>parseObservation({...prep,currency:'usd'}));
  const doc={...base,category:'document',documentType:'COA',issuer:'Named issuer',reference:'Issue A',batch:'B2',
    issued:'2025-01-10',expires:'2025-01-09',verification:'not-checked'};
  assert.throws(()=>parseObservation(doc,'2025-02-02'));
  assert.equal(parseObservation({...doc,expires:'2026-01-01'},'2025-02-02').details.verification,'not-checked');
});
test('independent decision is explicit and rationale required',()=>{
  const form={observation:'3',outcome:'source-confirmed',rationale:'Inspected the original dated source with its limits.',independent:'on'};
  assert.equal(parseDecision(form).outcome,'source-confirmed');
  assert.throws(()=>parseDecision({...form,independent:''}));
  assert.throws(()=>parseDecision({...form,rationale:'short'}));
  assert.throws(()=>parseDecision({...form,outcome:'publish'}));
});

test('social counts require explicitly licensed access; link-only identity stays available',()=>{
 const social={...base,category:'social',platform:'Instagram',handle:'fixture',ownership:'linked-by-brand',topic:'identity',followers:'123'};
 assert.throws(()=>parseObservation(social,'2025-02-02',false),/licensed social/);
 assert.throws(()=>parseObservation({...social,permissionRef:''},'2025-02-02',true),/licensed social/);
 assert.equal(parseObservation(social,'2025-02-02',true).details.followers,123);
 assert.equal(parseObservation({...social,followers:'',permissionRef:'',access:'',permissionChecked:''},'2025-02-02',false).details.followers,undefined);
});
