import { updateRecord } from '../lib/editorial.ts';
import { eligibleSource, reviewSource, sourceDirectory } from '../lib/assessment-policy.mjs';
import { readFeed } from '../lib/review-feed.mjs';
import assert from 'node:assert/strict';
import { attachReport, verifyReport } from '../lib/investigations.ts';
export async function checkInvestigations(db, editor, reviewer) {
  await db.query('BEGIN');
  try {
    const {
      rows: [company],
    } = await db.query(
      "SELECT id FROM records WHERE kind='company' AND status='published' ORDER BY id LIMIT 1",
    );
    const {
      rows: [a, b],
    } = await db.query(
      "INSERT INTO records(kind,slug,title,summary,body,author_id,parent_id) SELECT 'product','case-'||n,'Case','Fixture','Fixture',$1,$2 FROM generate_series(1,2) n RETURNING id",
      [editor, company.id],
    );
    const {
      rows: [s],
    } = await db.query(
      "INSERT INTO samples(product_id,sample_code,batch,acquisition,acquired_on,custodian_id,private_reference) VALUES($1,'TestCase','lot','retail_purchase',CURRENT_DATE,$2,'private-case') RETURNING id,acquired_on::text AS day",
      [a.id, editor],
    );
    const input = {
      record: a.id,
      sample: s.id,
      sku: 'F-1',
      provider: 'Test panel',
      method: 'Synthetic controls for an isolated test',
      observations: 'Synthetic observations for an isolated test',
      limitations: 'No real supplier was studied',
      funding: 'Synthetic fixture',
      date: s.day,
    };
    const custody = (actor) =>
      db.query(
        "INSERT INTO custody_events(sample_id,actor_id,event) VALUES($1,$2,'Synthetic transfer')",
        [s.id, actor],
      );
    assert.equal(await attachReport(db, editor, input), false);
    await custody(editor);
    assert.equal(
      await attachReport(db, editor, { ...input, record: b.id }),
      false,
    );
    assert.equal(
      await attachReport(db, editor, { ...input, date: '2001-01-01' }),
      false,
    );
    assert.equal(await attachReport(db, reviewer, input), false);
    assert.equal(await attachReport(db, editor, input), true);
    assert.equal(await attachReport(db, editor, input), false);
    await assert.rejects(verifyReport(db, a.id, editor), /separate reviewer/);
    await verifyReport(db, a.id, reviewer);
    await db.query('SAVEPOINT publish');
    const query = async (sql, args) => (await db.query(sql, args)).rows;
    const publish = (id) => query(
      "UPDATE records SET status='published',reviewer_id=$2,published_at=now() WHERE id=$1",
      [id, reviewer],
    );
    await publish(a.id);
    const [parent] = await query(
      "UPDATE records SET affiliation='No known conflict (reviewed)' WHERE id=$1 RETURNING slug",
      [company.id],
    );
    const criteria = {};
    for (const key of ['testing','documentation','identity','reputation','origin','traceability','service']) {
      const kind = key === 'testing' ? 'test' : key === 'documentation' ? 'document' : 'research';
      const [source] = await query(
        `INSERT INTO records(kind,slug,title,summary,body,author_id,parent_id,evidence)
         VALUES ($1,$2,'Research','Fixture','Fixture',$3,$4,'[{"status":"independent"}]') RETURNING id`,
        [kind, 'citation-' + key, editor, company.id],
      );
      if (key === 'testing') {
        assert.ok(await attachReport(db, editor, { ...input, record: source.id }));
        await verifyReport(db, source.id, reviewer);
      }
      await publish(source.id);
      assert.equal((await query(eligibleSource, [source.id, company.id, key])).length, 1);
      criteria[key] = {
        evidenceId: source.id, verified: true, score: 81,
        rationale: 'Isolated synthetic rationale for a test of source integrity.',
      };
    }
    const test = criteria.testing.evidenceId;
    assert.equal((await query(eligibleSource, [test, company.id, 'documentation'])).length, 0);
    await query(
      `INSERT INTO assessments(company_id,author_id,reviewer_id,criteria,coverage,score,result_status,conflicts,safety_concern,status,published_at)
       SELECT $1,$2,$3,$4,80,81,'rated',false,false,state,now() FROM (VALUES ('draft'),('published')) AS fixture(state)`,
      [company.id, editor, reviewer, JSON.stringify(criteria)],
    );
    const [{ id: draft }] = await query(
      "SELECT id FROM assessments WHERE company_id=$1 AND status='draft'", [company.id],
    );
    assert.equal((await query(reviewSource, [test, company.id, 'testing', draft])).length, 1);
    assert.equal((await query(sourceDirectory)).length, 7);
    const rating = async () => (await readFeed(
      {company: parent.slug, limit: 1}, query, 'https://example.org',
    )).trustIndex;
    assert.equal((await rating()).score, 81);
    await query('SAVEPOINT check_rating');
    await query('INSERT INTO reviewer_recusals(reviewer_id,company_id) VALUES($1,$2)', [reviewer,company.id]);
    assert.equal(await rating(), null);
    await query('ROLLBACK TO SAVEPOINT check_rating');
    await query('UPDATE assessments SET score=100 WHERE company_id=$1', [company.id]);
    assert.equal(await rating(), null);
    await query('ROLLBACK TO SAVEPOINT check_rating');
    assert.equal((await rating()).score, 81);
    const withdraw = id => updateRecord(
      db, id, reviewer, 'withdraw', 'This synthetic evidence was withdrawn.', '',
    );
    await assert.rejects(withdraw(company.id), /linked publications/);
    await assert.rejects(withdraw(a.id), /linked publications/);
    await query("UPDATE records SET evidence='[]' WHERE id=$1", [test]);
    assert.equal(await rating(), null);
    await withdraw(test);
    assert.deepEqual((await query(
      'SELECT status FROM assessments WHERE company_id=$1', [company.id],
    )).map(row => row.status), ['superseded','superseded']);
    await withdraw(a.id);
    await query('ROLLBACK TO SAVEPOINT publish');
    await custody(reviewer);
    await assert.rejects(verifyReport(db, a.id, reviewer), /separate reviewer/);
    console.log(
      'Passed sample ownership, custody, date, duplicate and independent reviewer checks',
    );
  } finally {
    await db.query('ROLLBACK');
  }
}
