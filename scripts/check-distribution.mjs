import assert from 'node:assert/strict';
import { impactQuery, updateRecord } from '../lib/editorial.ts';

export async function checkDistribution(db, author, reviewer, get, tool) {
  const create = async (kind, slug, parent = null) => (await db.query(
    `INSERT INTO records(kind,slug,title,summary,body,author_id,reviewer_id,parent_id,status,published_at)
     VALUES($1,$2,$2,'Public summary','Public test body',$3,$4,$5,'published',now()) RETURNING id`,
    [kind, slug, author, reviewer, parent],
  )).rows[0].id;
  const company = await create('company','parent-case');
  const product = await create('product','sample-case',company);
  const test = await create('test','lab-case',company);
  const sibling = await create('research','sibling-case',company);
  await db.query(`WITH sample AS (
    INSERT INTO samples(product_id,sample_code,batch,acquisition,acquired_on,custodian_id,private_reference)
    VALUES($1,'PRIVATE-CODE','Fixture Lot','retail_purchase',CURRENT_DATE,$2,'PRIVATE-REFERENCE') RETURNING id)
    INSERT INTO investigation_reports(record_id,sample_id,author_id,sku,provider,method,observations,limitations,funding,performed_on)
    SELECT $3,id,$2,'SKU1','Test panel','Controlled sensory test in an isolated fixture','Synthetic data for distribution checks only','Single test of a synthetic sample','No real funds',CURRENT_DATE FROM sample`,
    [product, author, test]);
  const change = async (id, op) => {
    await db.query('BEGIN');
    const [{ revision }] = (await db.query(impactQuery, [id])).rows;
    await updateRecord(db,id,reviewer,op,'Public notice for the isolated fixture only.','A new synthetic body after an independent correction in this fixture.',undefined,revision);
    await db.query('COMMIT');
  };
  await change(test,'correct');
  const path = '/api/v1/records/test/lab-case';
  const record = JSON.parse(await get(path)).record;
  assert.equal(record.report.batch,'Fixture Lot');
  assert.equal(record.changes.length,1);
  const ask = async () => (await tool('get_record',{kind:'test',slug:'lab-case'})).structuredContent.data;
  assert.deepEqual(await ask(),record);
  const html = await get('/lab-reports/lab-case');
  assert.match(html,/Fixture Lot/);
  const schema = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
    .map(match => JSON.parse(match[1])).find(item => item['@type'] === 'Report');
  assert.equal(schema.url, record.url);
  assert.equal(schema.reportNumber, record.id);
  assert.equal(schema.dateModified, record.updated_at);
  assert.deepEqual(schema.citation, []);
  assert.doesNotMatch(html+JSON.stringify(record),/PRIVATE-|private_reference|sample_code|previous_body|actor_id|custodian_id/);
  await get('/lab-reports/lab-case?page=2',404);
  await change(product,'withdraw');
  await get(path,404);
  await get('/lab-reports/lab-case',404);
  assert.equal(await ask(),null);
  assert.equal(JSON.parse(await get('/api/v1/records?kind=test')).records.length,0);
  assert.doesNotMatch(await get('/corrections'),/lab-case/);
  assert.doesNotMatch(await get('/sitemaps/1.xml'),/lab-case|sample-case/);
  await get('/research/sibling-case');
  await change(company,'withdraw');
  await get('/research/sibling-case',404);
  const notices = JSON.parse(await get('/api/v1/changes')).items;
  for (const id of [company, product, test, sibling]) {
    const removals = notices.filter(item => item.record_id === id);
    assert.equal(removals.length, 1);
    assert.equal(removals[0].operation, 'withdraw');
    assert.equal(removals[0].title, null);
    assert.equal(removals[0].url, null);
  }
  assert.equal((await db.query('SELECT status FROM records WHERE id=$1',[sibling])).rows[0].status,'published');
  console.log('Passed HTML, JSON, MCP, dependency and withdrawal checks');
}
