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
    await custody(reviewer);
    await assert.rejects(verifyReport(db, a.id, reviewer), /separate reviewer/);
    console.log(
      'Passed sample ownership, custody, date, duplicate and independent reviewer checks',
    );
  } finally {
    await db.query('ROLLBACK');
  }
}
