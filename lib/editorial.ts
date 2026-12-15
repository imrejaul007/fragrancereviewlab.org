import { disclosures } from './disclosures.mjs';
import type { PoolClient } from 'pg';
export const ratingsReady = () =>
  process.env.RATINGS_ENABLED === 'true' && disclosures().governance;
export async function eligible(
  c: PoolClient,
  reviewer: string,
  company: string,
) {
  const r = await c.query(
    'SELECT 1 FROM reviewer_recusals WHERE reviewer_id=$1 AND company_id=$2',
    [reviewer, company],
  );
  if (r.rowCount) throw Error('Recusal required');
}
// Publication locks the company and sampled product for share. Check links
// again under an exclusive row lock so a concurrent publication cannot slip in.
export const linkedPublications = `SELECT d.id,d.kind,d.title,d.updated_at FROM visible_records d
 WHERE d.status='published' AND d.id<>$1 AND
 (d.parent_id=$1 OR EXISTS (SELECT 1 FROM investigation_reports i
 JOIN samples s ON s.id=i.sample_id WHERE i.record_id=d.id AND s.product_id=$1))
 ORDER BY d.id`;

export const impactQuery = `SELECT count(*)::int AS total,
  md5(string_agg(id::text || ':' || extract(epoch from updated_at)::text, ',' ORDER BY id)) AS revision
  FROM (${linkedPublications}) links`;

export async function updateRecord(
  c: PoolClient,
  id: string,
  actor: string,
  operation: 'withdraw' | 'correct',
  note: string,
  body: string,
  revision?: { title: string; summary: string; version: string },
  confirmedImpact?: string,
) {
  if (note.length < 20 || (operation === 'correct' && body.length < 50))
    throw Error('Correction details required');
  const {
    rows: [r],
  } = await c.query(
    "SELECT *,updated_at::text AS version FROM records WHERE status='published' AND id=$1 AND author_id<>$2 FOR UPDATE",
    [id, actor],
  );
  if (!r) throw Error('No eligible published record');
  if (revision && revision.version !== r.version)
    throw Error('Record changed. Reload before deciding.');
  const title = revision?.title ?? r.title;
  const summary = revision?.summary ?? r.summary;
  if (
    operation === 'correct' &&
    (!title.trim() ||
      title.length > 180 ||
      !summary.trim() ||
      summary.length > 500 ||
      body.length > 20000)
  )
    throw Error('Invalid correction');
  await eligible(c, actor, r.parent_id ?? r.id);
  if (operation === 'withdraw') {
    const [impact] = (await c.query(impactQuery, [id])).rows;
    if (impact.total) {
      if (confirmedImpact !== impact.revision)
        throw Error('Review linked publications before withdrawing this record.');
      // Keep each dependent editorial decision intact. Downstream caches
      // still need a removal notice for every ID leaving public view.
      await c.query(
        `INSERT INTO record_changes(record_id,actor_id,operation,public_note,previous_body,previous_title,previous_summary)
         SELECT d.id,$2,'withdraw','Public access paused because a linked record was withdrawn.',d.body,d.title,d.summary
         FROM records d JOIN (${linkedPublications}) links ON d.id=links.id`,
        [id, actor],
      );
    }
  }
  await c.query(
    'INSERT INTO record_changes(record_id,actor_id,operation,public_note,previous_body,previous_title,previous_summary) VALUES($1,$2,$3,$4,$5,$6,$7)',
    [id, actor, operation, note, r.body, r.title, r.summary],
  );
  await c.query(
    'UPDATE records SET status=$2,body=$3,title=$4,summary=$5,updated_at=now() WHERE id=$1',
    [
      id,
      operation === 'withdraw' ? 'withdrawn' : 'published',
      operation === 'withdraw' ? r.body : body,
      operation === 'withdraw' ? r.title : title,
      operation === 'withdraw' ? r.summary : summary,
    ],
  );
  await c.query(
    `UPDATE assessments SET status='superseded' WHERE status IN ('draft','published')
      AND company_id=$1 AND ($2::text IN ('company','product') OR EXISTS
      (SELECT 1 FROM jsonb_each(criteria) e WHERE e.value->>'evidenceId'=$3))`,
    [r.parent_id ?? id, r.kind, String(id)],
  );
  await c.query('UPDATE records SET updated_at=now() WHERE id=$1', [
    r.parent_id,
  ]);
  await c.query(
    'INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)',
    [actor, operation, 'record:' + id],
  );
}
