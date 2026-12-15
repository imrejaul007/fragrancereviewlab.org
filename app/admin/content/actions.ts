'use server';
import { collectSourceChecks } from '../../../lib/source-checks.mjs';
import { redirect } from 'next/navigation';
import { user, originOK } from '../../../lib/auth';
import { transaction } from '../../../lib/db';
import { reviewItem as findGuide } from '../../../lib/languages';
import { guideDigest } from '../../../lib/guide-publication';
const val = (f: FormData, k: string, max = 3000) =>
  String(f.get(k) ?? '')
    .trim()
    .slice(0, max);
async function actor(role: string) {
  if (!(await originOK())) throw Error('Invalid origin');
  const me = await user();
  if (me?.role !== role) throw Error('Forbidden');
  return me;
}
export async function submitGuide(f: FormData) {
  const me = await actor('editor');
  const guide = findGuide(val(f, 'slug', 100));
  const notes = val(f, 'notes');
  if (
    !guide ||
    notes.length < 80 ||
    f.get('sources') !== 'on' ||
    f.get('conflicts') !== 'on'
  )
    throw Error('Source and conflict checks required');
  const digest = guideDigest(guide);
  if (f.get('revision-' + guide.slug) !== digest)
    throw Error('The page is out of date. Review the latest revision before submitting.');
  await transaction(async (c) => {
    const r = await c.query(
      'INSERT INTO guide_reviews(slug,digest,editor_id,source_notes) VALUES($1,$2,$3,$4) ON CONFLICT(slug,digest) DO NOTHING RETURNING id',
      [guide.slug, digest, me.id, notes],
    );
    if (!r.rowCount)
      throw Error(
        'This revision already has a review. Revise content before resubmitting.',
      );
    await c.query(
      "INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'guide-review-submitted',$2)",
      [me.id, 'guide:' + guide.slug + ':' + digest],
    );
  });
  redirect('/admin/content');
}
export async function decideGuide(f: FormData) {
  const me = await actor('reviewer');
  const id = val(f, 'id', 18),
    decision = val(f, 'decision', 20),
    notes = val(f, 'notes'),
    credit = val(f, 'credit', 150);
  if (
    !/^\d+$/.test(id) ||
    !['approved', 'rejected', 'revoked'].includes(decision) ||
    notes.length < 40
  )
    throw Error('Invalid decision');
  if (
    decision === 'approved' &&
    (process.env.PUBLICATION_ENABLED !== 'true' ||
      !credit ||
      f.get('technical') !== 'on' ||
      f.get('independence') !== 'on')
  )
    throw Error('Publication gate and independent technical approval required');
  await transaction(async (c) => {
    const r = await c.query(
      'SELECT * FROM guide_reviews WHERE id=$1 AND editor_id<>$2 FOR UPDATE',
      [id, me.id],
    );
    const row = r.rows[0];
    if (!row) throw Error('No eligible review');
    if (
      decision === 'revoked'
        ? row.status !== 'approved'
        : row.status !== 'pending'
    )
      throw Error('Invalid transition');
    const g = findGuide(row.slug);
    if (
      g &&
      'locale' in g &&
      decision === 'approved' &&
      f.get('native') !== 'on'
    )
      throw Error('Native review required');
    if (decision === 'approved' && (!g || guideDigest(g) !== row.digest))
      throw Error('Guide revision changed');
    const checks = decision === 'approved' && g && 'sources' in g
      ? collectSourceChecks(g.sources, f)
      : [];
    await c.query(
      'INSERT INTO guide_decisions(review_id,reviewer_id,decision,notes,credit,source_checks) VALUES($1,$2,$3,$4,$5,$6)',
      [id, me.id, decision, notes, credit || null, JSON.stringify(checks)],
    );
    await c.query(
      'UPDATE guide_reviews SET status=$1,reviewer_id=$2,review_notes=$3,reviewer_credit=$4,reviewed_at=now() WHERE id=$5',
      [decision, me.id, notes, credit || null, id],
    );
    await c.query(
      'INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)',
      [me.id, 'guide-' + decision, 'guide:' + row.slug + ':' + row.digest],
    );
  });
  redirect('/admin/content');
}
