// Discard all fixture rows. Never run against production.
import pg from 'pg';
import assert from 'node:assert/strict';
import {attachReport,verifyReport} from '../lib/investigations.ts';
import {addMeasurement,reviewMeasurement} from '../lib/lab-register.mjs';
const url=new URL(process.env.DATABASE_URL??'');
if(process.env.FRL_TEST_DB!=='isolated'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/fragrance_review_lab'||url.username!=='fragrance_review_lab_app')
  throw Error('Disposable dedicated runtime database only');
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
await db.connect();
try{
 await db.query('BEGIN');
 const {rows:[e,r,tr]}=await db.query("INSERT INTO accounts(email,display_name,password_hash,role) VALUES('lab-editor@example.invalid','Editor','unused','editor'),('lab-reviewer@example.invalid','Reviewer','unused','reviewer'),('lab-handling@example.invalid','Handler','unused','reviewer') RETURNING id");
 const {rows:[c]}=await db.query("INSERT INTO records(kind,slug,title,summary,body,author_id,reviewer_id,status,published_at) VALUES('company','lab-fixture-company','Fixture','Synthetic','Synthetic',$1,$2,'published',now()) RETURNING id",[e.id,r.id]);
 const {rows:[p]}=await db.query("INSERT INTO records(kind,slug,title,summary,body,author_id,parent_id) VALUES('product','lab-fixture-product','Fixture','Synthetic','Synthetic',$1,$2) RETURNING id",[e.id,c.id]);
 const {rows:[s]}=await db.query("INSERT INTO samples(product_id,sample_code,batch,acquisition,acquired_on,custodian_id,private_reference) VALUES($1,'LAB-FIXTURE','A','retail_purchase','2025-01-01',$2,'FIXTURE_LAB') RETURNING id",[p.id,e.id]);
 await db.query("INSERT INTO custody_events(sample_id,actor_id,event) VALUES($1,$2,'Fixture custody'),($1,$3,'Fixture handler')",[s.id,e.id,tr.id]);
 assert.ok(await attachReport(db,e.id,{record:p.id,sample:s.id,sku:'LAB-1',provider:'Fixture lab',method:'Synthetic method and control description, fixture only.',observations:'Synthetic observations for isolated test only.',limitations:'Synthetic values are not real findings.',funding:'Test fixture only.',date:'2025-01-03'}));
 const base={report:p.id,metric:'Density',method:'Fixture method A',date:'2025-01-02',kind:'numeric',value:'0.9800',unit:'g/mL',uncertainty:'0.0010',
   replicates:'3',instrument:'Fixture instrument',calibration:'Fixture calibration evidence',conditions:'Fixture recorded test conditions',controls:'Fixture control sample',limitations:'Synthetic not a real measurement',proof:'FIXTURE_LAB'};
 await assert.rejects(addMeasurement(db,r.id,base),/eligible/);
 await assert.rejects(addMeasurement(db,e.id,{...base,date:'2024-12-31'}),/eligible/);
 const m=await addMeasurement(db,e.id,base);
 await assert.rejects(verifyReport(db,p.id,r.id),/measurements/);
 const decision={measurement:m,outcome:'source-confirmed',rationale:'Checked original synthetic evidence and recorded method.',independent:'on'};
 await assert.rejects(reviewMeasurement(db,e.id,decision),/Independent/);
 await assert.rejects(reviewMeasurement(db,tr.id,decision),/Independent/);
 await reviewMeasurement(db,r.id,decision);
 await assert.rejects(reviewMeasurement(db,r.id,decision),/Decision already/);
 await verifyReport(db,p.id,r.id);
 await db.query("UPDATE records SET status='published',reviewer_id=$2,published_at=now() WHERE id=$1",[p.id,r.id]);
 await assert.rejects(reviewMeasurement(db,r.id,{...decision,outcome:'withdrawn'}),/Withdraw the published/);
 await db.query("UPDATE records SET status='withdrawn' WHERE id=$1",[p.id]);
 await reviewMeasurement(db,r.id,{...decision,outcome:'withdrawn'});
 assert.equal((await db.query("SELECT count(*) n FROM lab_measurements WHERE report_id=$1",[p.id])).rows[0].n,'1');
 assert.equal((await db.query("SELECT count(*) n FROM lab_measurement_decisions WHERE measurement_id=$1",[m])).rows[0].n,'2');
 console.log('Lab exact values, sample linkage, publication gate, independent review and withdrawal passed.');
}finally{await db.query('ROLLBACK');await db.end()}
