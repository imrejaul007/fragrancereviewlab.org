import type { PoolClient } from 'pg';
export const ratingsReady = () =>
  process.env.RATINGS_ENABLED === 'true' &&
  process.env.GOVERNANCE_APPROVED === 'true';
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
) {
  if (note.length < 20 || (operation === 'correct' && body.length < 50))
    throw Error('Correction details required');
  const {
    rows: [r],
  } = await c.query(
    "SELECT * FROM records WHERE status='published' AND id=$1 AND author_id<>$2 FOR UPDATE",
    [id, actor],
  );
  if (!r) throw Error('No eligible published record');
  await eligible(c, actor, r.parent_id ?? r.id);
  await c.query(
    'INSERT INTO record_changes(record_id,actor_id,operation,public_note,previous_body) VALUES($1,$2,$3,$4,$5)',
    [id, actor, operation, note, r.body],
  );
  await c.query(
    'UPDATE records SET status=$2,body=$3,updated_at=now() WHERE id=$1',
    [
      id,
      operation === 'withdraw' ? 'withdrawn' : 'published',
      operation === 'withdraw' ? r.body : body,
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
