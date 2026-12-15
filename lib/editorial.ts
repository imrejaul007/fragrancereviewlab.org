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
export async function updateRecord(
  c: PoolClient,
  id: string,
  actor: string,
  operation: 'withdraw' | 'correct',
  note: string,
  body: string,
  revision?: { title: string; summary: string; version: string },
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
    `UPDATE assessments SET status='superseded' WHERE status='published' AND
 (company_id=$1 OR EXISTS (SELECT 1 FROM jsonb_each(criteria) e WHERE e.value->>'evidenceId'=$2))`,
    [id, String(id)],
  );
  await c.query('UPDATE records SET updated_at=now() WHERE id=$1', [
    r.parent_id,
  ]);
  await c.query(
    'INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)',
    [actor, operation, 'record:' + id],
  );
}
