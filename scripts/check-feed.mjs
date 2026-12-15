// Run against an isolated, migrated CI database only. Roll back every fixture.
import assert from 'node:assert/strict';
import pg from 'pg';
import { parseFeed, readFeed } from '../lib/review-feed.mjs';
export async function check(client) {
  const query = async (sql, args = []) => (await client.query(sql, args)).rows;
  const feed = (qs) =>
    readFeed(
      parseFeed(new URLSearchParams('company=one' + qs)),
      query,
      'https://example.org',
    );
  await query('BEGIN');
  try {
    const ids = (
      await query(
        "INSERT INTO accounts(email,display_name,password_hash) SELECT 'fixture'||i||'@example.invalid','Private name','unused' FROM generate_series(1,5) i RETURNING id",
      )
    ).map((a) => a.id);
    const [editor, reviewer, a, b, c] = ids;
    async function profile(kind, slug, parent = null) {
      return (
        await query(
          "INSERT INTO records(kind,slug,title,summary,body,author_id,reviewer_id,status,published_at,parent_id) VALUES ($1,$2,$2,'Public summary','Private field',$3,$4,'published',now(),$5) RETURNING id",
          [kind, slug, editor, reviewer, parent],
        )
      )[0].id;
    }
    const company = await profile('company', 'one'),
      other = await profile('company', 'two'),
      product = await profile('product', 'oil', company);
    await profile('product', 'unrelated', other);
    assert.equal(await feed('&product=unrelated'), null);
    assert.equal((await feed('')).community.average, null);
    await query(
      "INSERT INTO assessments(company_id,author_id,reviewer_id,criteria,coverage,score,result_status,conflicts,safety_concern,status,published_at) VALUES ($1,$2,$3,'{}',95,81,'rated',false,false,'published',now())",
      [company, editor, reviewer],
    );
    assert.equal((await feed('')).trustIndex, null);
    const criteria = {};
    for (const key of ['testing','documentation','identity','reputation','origin','traceability','service','listing','pricing','delivery']) {
      const evidenceId = await profile('document', key, company);
      criteria[key] = { evidenceId, score: 81, verified: true,
        rationale: 'Isolated test of independently verified evidence.' };
    }
    await query('UPDATE assessments SET criteria=$1 WHERE company_id=$2', [JSON.stringify(criteria),company]);
    async function submit(
      record,
      user,
      rating,
      text,
      share,
      status = 'published',
      verified = 'unverified',
    ) {
      await query(
        'INSERT INTO submissions(record_id,account_id,kind,rating,body,share_text,status,moderator_id,purchase_status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [
          record,
          user,
          rating ? 'review' : 'complaint',
          rating,
          text,
          share,
          status,
          reviewer,
          verified,
        ],
      );
    }
    await submit(product, a, 1, 'Low', true);
    await submit(product, b, 5, 'Private field', false);
    await submit(product, c, 3, 'Middle', true, 'published', 'verified');
    await submit(product, editor, 5, 'Private field', true, 'pending');
    await submit(product, b, null, 'Private field', true);
    await submit(company, a, 4, 'Company', true);
    await submit(company, b, 1, 'Private field', true, 'rejected');
    const d = await feed('&product=oil&limit=1');
    assert.deepEqual(d.community, {
      average: 3,
      scale: 5,
      count: 3,
      verifiedCount: 1,
      sharedTextCount: 2,
    });
    assert.equal(d.trustIndex, null);
    assert.equal(d.reviews[0].text, 'Middle');
    assert.equal(d.reviews.length, 1);
    assert.ok(!JSON.stringify(d).includes('Private'));
    assert.ok(d.nextBefore);
    const next = await feed('&product=oil&limit=1&before=' + d.nextBefore);
    assert.equal(next.reviews[0].text, 'Low');
    assert.equal(next.nextBefore, null);
    assert.deepEqual(next.community, d.community);
    const home = await feed('');
    assert.equal(home.trustIndex, null, 'documents alone cannot substantiate testing');
    assert.equal(home.community.average, 4);
    await query("UPDATE records SET status='withdrawn' WHERE id=$1", [criteria.identity.evidenceId]);
    assert.equal((await feed('')).trustIndex, null);
    await query('UPDATE submissions SET share_text=false WHERE account_id=$1', [
      a,
    ]);
    assert.equal((await feed('')).reviews.length, 0);
    await query("UPDATE records SET status='withdrawn' WHERE id=$1", [company]);
    assert.equal(await feed('&product=oil'), null);
    assert.equal(await feed(''), null);
    console.log('Review feed integration passed');
  } finally {
    await query('ROLLBACK');
  }
}
if (process.env.FRL_TEST_DB === 'isolated') {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await check(client);
  } finally {
    await client.end();
  }
}
