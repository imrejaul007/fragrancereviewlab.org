// Only the disposable VPS-style restricted-role database in CI.
import assert from 'node:assert/strict';
import pg from 'pg';
import {recordObservation,decideObservation} from '../lib/evidence-register.mjs';
import {parseLeads,enqueueLeads} from '../lib/lead-import.mjs';
import {randomBytes} from 'node:crypto';
import {addFile,readFile} from '../lib/evidence-vault.mjs';
const url=new URL(process.env.DATABASE_URL??'');
if(process.env.FRL_TEST_DB!=='isolated'||!['localhost','127.0.0.1'].includes(url.hostname)||
  url.pathname!=='/fragrance_review_lab'||url.username!=='fragrance_review_lab_app')
  throw Error('Isolated restricted runtime fixture required');
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
await db.connect();
try{
  await db.query('BEGIN');
  const {rows:[editor,reviewer,consumer]}=await db.query(
    "INSERT INTO accounts(email,display_name,password_hash,role) VALUES('source-editor@example.invalid','Fixture editor','unused','editor'),('source-reviewer@example.invalid','Fixture reviewer','unused','reviewer'),('source-consumer@example.invalid','Fixture consumer','unused','consumer') RETURNING id");
  const {rows:[company,other]}=await db.query(
    "INSERT INTO records(kind,slug,title,summary,body,author_id) VALUES('company','fixture-company','Company','Fixture','Fixture',$1),('company','fixture-other','Other','Fixture','Fixture',$1) RETURNING id",[editor.id]);
  const {rows:[product]}=await db.query(
    "INSERT INTO records(kind,slug,title,summary,body,author_id,parent_id) VALUES('product','fixture-product','Product','Fixture','Fixture',$1,$2) RETURNING id",[editor.id,company.id]);
  const {rows:[sample]}=await db.query(
    "INSERT INTO samples(product_id,sample_code,batch,acquisition,acquired_on,custodian_id,private_reference) VALUES($1,'FIXTURE-SAMPLE','B','retail_purchase','2025-01-30',$2,'FIXTURE_001') RETURNING id",[product.id,editor.id]);
  const base={company:company.id,product:product.id,observed:'2025-02-01',category:'reputation',
    label:'Synthetic source',url:'https://example.org/profile',proof:'FRL_FIXTURE',
    summary:'Synthetic observation for isolated test only.',limitations:'Synthetic data not real evidence.',
    platform:'Google Maps',profile:'Fixture branch',access:'manual-public-observation',permissionChecked:'on'};
  await assert.rejects(recordObservation(db,editor.id,{...base,scale:'5',rating:'4',count:'10'}),/licensed aggregate retention/);
  await assert.rejects(recordObservation(db,consumer.id,base),/Forbidden/);
  await assert.rejects(recordObservation(db,editor.id,{...base,company:other.id}),/Product must belong/);
  const source=await recordObservation(db,editor.id,base);
  const procurement=await recordObservation(db,editor.id,{...base,category:'procurement',url:'',sample:sample.id,
    channel:'retail-web',orderDate:'2025-01-29',quantity:'100',unit:'ml',cost:'25',currency:'USD',condition:'Fixture condition'});
  assert.ok(procurement);
  await assert.rejects(recordObservation(db,editor.id,{...base,category:'procurement',url:'',sample:sample.id,
    channel:'retail-web',orderDate:'2025-01-31',quantity:'100',unit:'ml',cost:'25',currency:'USD',condition:'Fixture condition'}),/Purchased sample/);
  const doc=await recordObservation(db,editor.id,{...base,category:'document',url:'',documentType:'SDS',
    issuer:'Fixture issuer',reference:'Fixture version',batch:'Scope B',verification:'not-checked'});
  const key=randomBytes(32), bytes=Buffer.from('%PDF-1.4\nSYNTHETIC ISOLATED FIXTURE');
  await assert.rejects(addFile(db,editor.id,{observation:source,label:'Provider PDF',bytes},key),/provider PDF retention is disabled/);
  const file=await addFile(db,editor.id,{observation:doc,label:'Fixture evidence',bytes},key);
  // Simulate a legacy provider PDF using the same encrypted row shape; it must never be served.
  const {rows:[legacy]}=await db.query(`INSERT INTO evidence_files(observation_id,uploader_id,label,sha256,key_id,bytes,nonce,tag,ciphertext) SELECT $1,uploader_id,label,sha256,key_id,bytes,nonce,tag,ciphertext FROM evidence_files WHERE id=$2 RETURNING id`,[source,file]);
  assert.equal(await readFile(db,editor.id,legacy.id,key),null);
  assert.equal(await readFile(db,reviewer.id,legacy.id,key),null);
  assert.deepEqual(await readFile(db,editor.id,file,key),bytes);
  assert.deepEqual(await readFile(db,reviewer.id,file,key),bytes);
  assert.equal(await readFile(db,consumer.id,file,key),null);
  await assert.rejects(addFile(db,editor.id,{observation:doc,label:'Duplicate',bytes},key),/already retained/);
  const deal={observation:source,outcome:'source-confirmed',independent:'on',rationale:'Checked isolated fixture scope and original source.'};
  await assert.rejects(decideObservation(db,editor.id,deal),/Forbidden/);
  await assert.rejects(decideObservation(db,reviewer.id,{...deal,outcome:'withdrawn'}),/No eligible/);
  await decideObservation(db,reviewer.id,deal);
  await decideObservation(db,reviewer.id,{...deal,observation:doc});
  await assert.rejects(addFile(db,editor.id,{observation:doc,label:'Late evidence',bytes},key),/pending observation/);
  await assert.rejects(decideObservation(db,reviewer.id,deal),/No eligible/);
  await decideObservation(db,reviewer.id,{...deal,outcome:'withdrawn'});
  await assert.rejects(decideObservation(db,reviewer.id,{...deal,outcome:'withdrawn'}),/No eligible/);
  await db.query('INSERT INTO reviewer_recusals(reviewer_id,company_id) VALUES($1,$2)',[reviewer.id,company.id]);
  await assert.rejects(decideObservation(db,reviewer.id,{...deal,observation:doc}),/Recusal required/);
  assert.equal(await readFile(db,reviewer.id,file,key),null);
  assert.equal((await db.query('SELECT count(*) n FROM evidence_files')).rows[0].n,'2');
  console.log('Encrypted evidence storage, audit and scoped file access passed.');
  assert.equal((await db.query('SELECT count(*) n FROM source_observations')).rows[0].n,'3');
  assert.equal((await db.query('SELECT count(*) n FROM source_decisions')).rows[0].n,'3');
  assert.equal((await db.query('SELECT count(*) n FROM visible_records')).rows[0].n,'0');
  assert.equal((await db.query('SELECT count(*) n FROM visible_assessments')).rows[0].n,'0');
  const candidates=parseLeads(JSON.stringify([{name:'Fixture candidate',country:'IN',role:'wholesaler',website:'https://example.org',source:'https://example.org/listing',observed:'2025-01-01',scope:'Synthetic candidate observation for isolated test only.'}]),['IN']);
  await assert.rejects(enqueueLeads(db,reviewer.id,candidates),/Editor required/);
  assert.deepEqual(await enqueueLeads(db,editor.id,[...candidates,...candidates]),{inserted:1,duplicates:1});
  assert.deepEqual(await enqueueLeads(db,editor.id,candidates),{inserted:0,duplicates:1});
  assert.equal((await db.query('SELECT count(*) n FROM research_tasks')).rows[0].n,'1');
  assert.equal((await db.query('SELECT count(*) n FROM visible_records')).rows[0].n,'0');
  console.log('Restricted-role candidate batch import, duplicate handling and non-public state passed.');
  console.log('Restricted-role private source intake, procurement matching, review, recusal and withdrawal passed.');
}finally{
  await db.query('ROLLBACK');
  await db.end();
}
