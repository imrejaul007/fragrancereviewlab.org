// Isolated restricted runtime tests. No provider requests, credentials or real observations.
import assert from 'node:assert/strict';
import pg from 'pg';
import {proposePermission,decidePermission} from '../lib/provider-permissions.mjs';
import {recordObservation,decideObservation} from '../lib/evidence-register.mjs';
const url=new URL(process.env.DATABASE_URL??'');
if(process.env.FRL_TEST_DB!=='isolated'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/fragrance_review_lab'||url.username!=='fragrance_review_lab_app')throw Error('Isolated restricted fixture required');
const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect();
const old=process.env.FRL_EXTERNAL_AGGREGATES_ENABLED;
const date=new Date().toISOString().slice(0,10),next=new Date(Date.now()+86400000).toISOString().slice(0,10);
try{
 await db.query('BEGIN');process.env.FRL_EXTERNAL_AGGREGATES_ENABLED='true';
 const {rows:[e,v,w]}=await db.query("INSERT INTO accounts(email,display_name,password_hash,role) VALUES('provider-editor@example.invalid','Fixture editor','unused','editor'),('provider-reviewer@example.invalid','Fixture reviewer','unused','reviewer'),('provider-other@example.invalid','Other reviewer','unused','reviewer') RETURNING id");
 const {rows:[company,other]}=await db.query("INSERT INTO records(kind,slug,title,summary,body,author_id) VALUES('company','provider-fixture','Fixture','Fixture','Fixture',$1),('company','other-provider-fixture','Other','Fixture','Fixture',$1) RETURNING id",[e.id]);
 const grant={company:company.id,category:'reputation',platform:'Trustpilot',profile:'Fixture exact profile',access:'authorized-api',permissionRef:'FIXTURE_LICENSE',validFrom:date,retainUntil:next,scope:'Synthetic private retention permission for fixture only.',attested:'on'};
 const observation={company:company.id,category:'reputation',label:'Synthetic source',url:'https://example.org/fixture',observed:date,proof:'TEST_CASE',summary:'Synthetic isolated numerical observation.',limitations:'Not a real external rating or company.',platform:grant.platform,profile:grant.profile,access:grant.access,permissionRef:grant.permissionRef,permissionChecked:'on',scale:'5',rating:'4',count:'10'};
 await assert.rejects(recordObservation(db,e.id,observation),/Current approved exact/);
 const id=await proposePermission(db,e.id,grant);
 await assert.rejects(recordObservation(db,e.id,observation),/Current approved exact/);
 const decision={permission:id,outcome:'approved',independent:'on',rationale:'Reviewed synthetic scoped fixture permission.'};
 await assert.rejects(decidePermission(db,e.id,decision),/Forbidden/);
 await db.query('INSERT INTO reviewer_recusals(reviewer_id,company_id) VALUES($1,$2)',[w.id,company.id]);
 await assert.rejects(decidePermission(db,w.id,decision),/Recusal/);
 await decidePermission(db,v.id,decision);
 await assert.rejects(recordObservation(db,e.id,{...observation,company:other.id}),/Current approved exact/);
 await assert.rejects(recordObservation(db,e.id,{...observation,profile:'Wrong profile'}),/Current approved exact/);
 await assert.rejects(recordObservation(db,e.id,{...observation,observed:'2025-01-01'}),/Current approved exact/);
 const future=await proposePermission(db,e.id,{...grant,permissionRef:'FUTURE_FIXTURE',validFrom:next,retainUntil:next});
 await decidePermission(db,v.id,{...decision,permission:future});
 await assert.rejects(recordObservation(db,e.id,{...observation,permissionRef:'FUTURE_FIXTURE'}),/Current approved exact/);
 const source=await recordObservation(db,e.id,observation);
 assert.equal((await db.query('SELECT permission_current FROM provider_observation_status WHERE id=$1',[source])).rows[0].permission_current,true);
 // A named social profile also needs its own permission, not a review-platform license.
 const social={...observation,category:'social',platform:'Instagram',handle:'Fixture handle',ownership:'linked-by-brand',topic:'identity',followers:'25'};
 await assert.rejects(recordObservation(db,e.id,social),/Current approved exact/);
 const socialId=await proposePermission(db,e.id,{...grant,category:'social',platform:'Instagram',profile:'Fixture handle',permissionRef:'SOCIAL_FIXTURE'});
 await decidePermission(db,v.id,{...decision,permission:socialId});
 assert.ok(await recordObservation(db,e.id,{...social,permissionRef:'SOCIAL_FIXTURE'}));
 await decidePermission(db,v.id,{...decision,outcome:'revoked'});
 assert.equal((await db.query('SELECT permission_current FROM provider_observation_status WHERE id=$1',[source])).rows[0].permission_current,false);
 await assert.rejects(recordObservation(db,e.id,observation),/Current approved exact/);
 await assert.rejects(decideObservation(db,v.id,{observation:source,outcome:'source-confirmed',independent:'on',rationale:'Synthetic scope and source review only.'}),/Current approved exact/);
 await decideObservation(db,v.id,{observation:source,outcome:'insufficient',independent:'on',rationale:'Synthetic permission was revoked before source review.'});
 await decideObservation(db,v.id,{observation:source,outcome:'withdrawn',independent:'on',rationale:'Synthetic observation withdrawn after rights review.'});
 process.env.FRL_EXTERNAL_AGGREGATES_ENABLED='false';
 assert.ok(await recordObservation(db,e.id,{...observation,scale:'',rating:'',count:'',permissionRef:'',access:'manual-public-observation'}));
 assert.equal((await db.query('SELECT count(*)::int n FROM visible_records')).rows[0].n,0);
 console.log('Scoped provider permission, role separation, social scope, revocation and link-only checks passed.');
}finally{await db.query('ROLLBACK');await db.end();if(old===undefined)delete process.env.FRL_EXTERNAL_AGGREGATES_ENABLED;else process.env.FRL_EXTERNAL_AGGREGATES_ENABLED=old}
