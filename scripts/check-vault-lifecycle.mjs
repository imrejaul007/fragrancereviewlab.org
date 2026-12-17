// Owner-only integration test. The entire fixture is rolled back.
import assert from 'node:assert/strict';
import pg from 'pg';
import {randomBytes} from 'node:crypto';
import {addFile,readFile} from '../lib/evidence-vault.mjs';
import {recordObservation,decideObservation} from '../lib/evidence-register.mjs';
import {inspectOrRotate,disposeEvidence,assertVaultOwner} from '../lib/vault-lifecycle.mjs';
const url=new URL(process.env.DATABASE_URL??'');
if(process.env.FRL_TEST_DB!=='isolated'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/fragrance_review_lab'||url.username!=='fragrance_review_lab_owner')throw Error('Isolated owner fixture only');
const c=new pg.Client({connectionString:process.env.DATABASE_URL});await c.connect();
const oldKey=randomBytes(32),nextKey=randomBytes(32),bad=randomBytes(32), bytes=Buffer.from('%PDF-1.4\nIsolated test evidence only');
try{
 await c.query('BEGIN');
 await assertVaultOwner(c);
 const {rows:[editor,reviewer,other]}=await c.query("INSERT INTO accounts(email,display_name,password_hash,role) VALUES('vault-editor@example.invalid','Fixture editor','unused','editor'),('vault-reviewer@example.invalid','Fixture reviewer','unused','reviewer'),('vault-other@example.invalid','Other fixture','unused','reviewer') RETURNING id");
 const {rows:[company]}=await c.query("INSERT INTO records(kind,slug,title,summary,body,author_id) VALUES('company','vault-fixture','Fixture','Fixture','Fixture',$1) RETURNING id",[editor.id]);
 const observation=await recordObservation(c,editor.id,{company:company.id,observed:'2025-01-01',category:'document',label:'Fixture evidence',proof:'VAULT_TEST',summary:'Isolated fixture document observation.',limitations:'Synthetic evidence only.',documentType:'SDS',issuer:'Fixture',reference:'Fixture',batch:'Fixture batch',verification:'not-checked'});
 const file=await addFile(c,editor.id,{observation,label:'Fixture',bytes},oldKey);
 const file2=await addFile(c,editor.id,{observation,label:'Fixture 2',bytes:Buffer.concat([bytes,Buffer.from('2')])},oldKey);
 const original=(await c.query('SELECT sha256,nonce FROM evidence_files WHERE id=$1',[file])).rows[0];
 assert.deepEqual(await inspectOrRotate(c,{oldKey,nextKey}),{checked:2,rotated:0});
 await assert.rejects(inspectOrRotate(c,{oldKey:bad}),/mismatch/);
 await assert.rejects(inspectOrRotate(c,{oldKey,nextKey:oldKey}),/differ/);
 // Inject a different key on the second file; the caller must roll back the
 // partial operation rather than leaving the first file on the replacement key.
 await c.query('SAVEPOINT wrong_second');
 await c.query("UPDATE evidence_files SET key_id='0000000000000000' WHERE id=$1",[file2]);
 await assert.rejects(inspectOrRotate(c,{oldKey,nextKey,apply:true,caseRef:'TEST_FAILED_ROTATE'}),/mismatch/);
 await c.query('ROLLBACK TO SAVEPOINT wrong_second');
 assert.deepEqual(await inspectOrRotate(c,{oldKey}),{checked:2,rotated:0});
 assert.deepEqual(await inspectOrRotate(c,{oldKey,nextKey,apply:true,caseRef:'TEST_ROTATE'}),{checked:2,rotated:2});
 assert.deepEqual(await inspectOrRotate(c,{oldKey:nextKey}),{checked:2,rotated:0});
 assert.deepEqual(await readFile(c,editor.id,file,nextKey),bytes);
 await assert.rejects(readFile(c,editor.id,file,oldKey),/mismatch/);
 const after=(await c.query('SELECT sha256,nonce FROM evidence_files WHERE id=$1',[file])).rows[0];
 assert.equal(after.sha256,original.sha256);assert.notDeepEqual(after.nonce,original.nonce);
 const req={file,sha256:original.sha256,editor:editor.id,reviewer:reviewer.id,caseRef:'TEST_DISPOSE',authorized:true,holdCleared:true,dependenciesReviewed:true};
 await assert.rejects(disposeEvidence(c,req),/withdrawn evidence/);
 const decision={observation,outcome:'source-confirmed',independent:'on',rationale:'Checked synthetic isolated evidence scope only.'};
 await decideObservation(c,reviewer.id,decision);
 await decideObservation(c,reviewer.id,{...decision,outcome:'withdrawn'});
 await assert.rejects(disposeEvidence(c,{...req,holdCleared:false}),/hold/);
 await assert.rejects(disposeEvidence(c,{...req,sha256:'0'.repeat(64)}),/withdrawn evidence/);
 await c.query('INSERT INTO reviewer_recusals(reviewer_id,company_id) VALUES($1,$2)',[other.id,company.id]);
 await assert.rejects(disposeEvidence(c,{...req,reviewer:other.id}),/withdrawn evidence/);
 assert.deepEqual(await disposeEvidence(c,req),{eligible:1,disposed:0});
 assert.deepEqual(await disposeEvidence(c,req,{apply:true}),{eligible:1,disposed:1});
 assert.equal(await readFile(c,editor.id,file,nextKey),null);
 assert.ok(await readFile(c,editor.id,file2,nextKey));
 assert.equal((await c.query('SELECT count(*)::int AS n FROM evidence_disposals WHERE file_id=$1',[file])).rows[0].n,1);
 assert.equal((await c.query("SELECT count(*)::int AS n FROM audit_events WHERE action='vault-key-rotated'")).rows[0].n,1);
 await assert.rejects(disposeEvidence(c,req,{apply:true}),/withdrawn evidence/);
 console.log('Owner-only vault verification, key rotation, hold checks and exact withdrawn-file disposal passed.');
}finally{await c.query('ROLLBACK');await c.end();oldKey.fill(0);nextKey.fill(0);bad.fill(0)}
