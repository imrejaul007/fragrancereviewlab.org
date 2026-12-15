'use server';
import { disclosures } from '../../../lib/disclosures.mjs';
import { redirect } from 'next/navigation';
import { originOK, user } from '../../../lib/auth';
import { transaction } from '../../../lib/db';
import { updateRecord, eligible } from '../../../lib/editorial';
const field = (f: FormData, k: string, n = 500) =>
  String(f.get(k) ?? '')
    .trim()
    .slice(0, n);
async function reviewer() {
  if (!(await originOK())) throw Error('Invalid origin');
  const me = await user();
  if (me?.role !== 'reviewer') throw Error('Reviewer required');
  return me.id as string;
}
export async function change(f: FormData) {
  const me = await reviewer(),
    id = field(f, 'record'),
    op = field(f, 'action');
  if (
    !/^\d{1,18}$/.test(id) ||
    !['correct', 'withdraw'].includes(op) ||
    f.get('checked') !== 'on'
  )
    throw Error('Incomplete review');
  if (
    op === 'correct' &&
    (!disclosures().governance || process.env.PUBLICATION_ENABLED !== 'true')
  )
    throw Error('Publication disabled');
  await transaction((c) =>
    updateRecord(
      c,
      id,
      me,
      op === 'correct' ? 'correct' : 'withdraw',
      field(f, 'note'),
      field(f, 'body', 20001),
      {
        title: field(f, 'title', 181),
        summary: field(f, 'summary', 501),
        version: field(f, 'version'),
      },
      field(f, 'impact', 32),
    ),
  );
  redirect('/admin/decisions?done=1');
}
export async function proof(f: FormData) {
  const me = await reviewer(),
    id = field(f, 'submission'),
    op = field(f, 'decision'),
    ref = field(f, 'reference');
  if (
    !/^\d{1,18}$/.test(id) ||
    !['verify', 'revoke', 'remove'].includes(op) ||
    !/^[-A-Za-z0-9_]{6,64}$/.test(ref)
  )
    throw Error('Invalid review reference');
  await transaction(async (c) => {
    const {
      rows: [s],
    } = await c.query(
      `SELECT s.record_id,s.kind,coalesce(r.parent_id,r.id) AS company FROM submissions s JOIN records r ON r.id=s.record_id
 WHERE s.id=$1 AND s.account_id<>$2 AND s.status='published' FOR UPDATE OF s`,
      [id, me],
    );
    if (!s || (op !== 'remove' && s.kind !== 'review'))
      throw Error('No eligible submission');
    await eligible(c, me, s.company);
    await c.query(
      'INSERT INTO moderation_checks(submission_id,reviewer_id,decision,reference) VALUES($1,$2,$3,$4)',
      [id, me, op, ref],
    );
    if (op === 'remove')
      await c.query(
        "UPDATE submissions SET status='rejected',share_text=false WHERE id=$1",
        [id],
      );
    else
      await c.query('UPDATE submissions SET purchase_status=$2 WHERE id=$1', [
        id,
        op === 'verify' ? 'verified' : 'unverified',
      ]);
    await c.query('UPDATE records SET updated_at=now() WHERE id=$1', [
      s.record_id,
    ]);
  });
  redirect('/admin/decisions?done=1');
}
export async function recuse(f: FormData) {
  const me = await reviewer();
  await transaction(async (c) => {
    const r = await c.query(
      "INSERT INTO reviewer_recusals(reviewer_id,company_id) SELECT $1,id FROM records WHERE kind='company' AND id=$2 ON CONFLICT DO NOTHING RETURNING company_id",
      [me, field(f, 'company')],
    );
    if (!r.rowCount) throw Error('Unknown or already excluded company');
    await c.query(
      "INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'recuse',$2)",
      [me, 'company:' + r.rows[0].company_id],
    );
  });
  redirect('/admin/decisions?done=1');
}
