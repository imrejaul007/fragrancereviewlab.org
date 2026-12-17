'use server';
import { disclosures } from '../lib/disclosures.mjs';
import { verifyReport } from '../lib/investigations';
import { checkModeration } from '../lib/moderation-cases.mjs';
import { redirect } from 'next/navigation';
import { query, transaction } from '../lib/db';
import {
  user,
  password,
  verify,
  login,
  logout,
  originOK,
  throttle,
} from '../lib/auth';
import { communityOpen, registrationOpen } from '../lib/accounts';
import { eligible } from '../lib/editorial';
import { sections, categories } from '../lib/catalog';
const str = (f: FormData, k: string, max = 3000) =>
  String(f.get(k) ?? '')
    .trim()
    .slice(0, max);
function go(path: string, message: string): never {
  redirect(path + '?message=' + encodeURIComponent(message));
}
async function origin() {
  if (!(await originOK())) throw Error('Invalid origin');
}
export async function authenticate(f: FormData) {
  await origin();
  const email = str(f, 'email', 254).toLowerCase(),
    pass = str(f, 'password', 129),
    name = str(f, 'name', 80);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || pass.length < 12 || pass.length > 128)
    go(
      '/account',
      'Use a valid email and a password with 12 to 128 characters.',
    );
  if (
    !(await throttle('auth', email, 8)) ||
    !(await throttle('auth-global', 'all', 300))
  )
    go('/account', 'Too many requests. Try again later.');
  let id: string | undefined;
  if (f.get('mode') === 'register') {
    if (!registrationOpen())
      go('/account', 'Registration is closed during prelaunch.');
    if (name.length < 2) go('/account', 'Enter a display name.');
    const rows = await query(
      'INSERT INTO accounts(email,display_name,password_hash) VALUES($1,$2,$3) ON CONFLICT(email) DO NOTHING RETURNING id',
      [email, name, password(pass)],
    );
    id = rows[0]?.id;
  } else {
    const [a] = await query(
      'SELECT id,password_hash FROM accounts WHERE email=$1 AND closed_at IS NULL',
      [email],
    );
    if (a && verify(pass, a.password_hash)) id = a.id;
  }
  if (!id) go('/account', 'Unable to sign in or create account.');
  await login(id);
  redirect('/account');
}
export async function signout() {
  await origin();
  await logout();
  redirect('/');
}
export async function submitExperience(f: FormData) {
  await origin();
  const me = await user();
  if (!me) redirect('/account');
  if (!communityOpen() || !me.verified_at)
    go('/account', 'Community access requires an active verified account.');
  const id = str(f, 'id', 20),
    kind = str(f, 'kind', 20),
    body = str(f, 'body');
  const path = str(f, 'returnTo', 250);
  if (!/^\/[a-z-]+\/[a-z0-9-]+$/.test(path)) redirect('/');
  if (
    !/^\d+$/.test(id) ||
    !['review', 'complaint', 'correction', 'response'].includes(kind) ||
    body.length < 30 ||
    !f.get('attest')
  )
    go(path, 'Please complete all required fields.');
  const rating = kind === 'review' ? Number(f.get('rating')) : null;
  if (
    rating !== null &&
    (!Number.isInteger(rating) || rating < 1 || rating > 5)
  )
    go(path, 'Invalid rating.');
  if (!(await throttle('submission', String(me.id), 5)))
    go(path, 'Submission limit reached.');
  const rows = await query(
    "INSERT INTO submissions(account_id,record_id,kind,rating,body,share_text) SELECT $1,id,$3,$4,$5,($6 AND kind IN (\'company\',\'product\')) FROM visible_records WHERE id=$2 AND status='published' ON CONFLICT DO NOTHING RETURNING id",
    [
      me.id,
      id,
      kind,
      rating,
      body,
      kind === 'review' && f.get('shareText') === 'on',
    ],
  );
  go(
    path,
    rows.length
      ? 'Submitted for moderation.'
      : 'Submission already exists or record is unavailable.',
  );
}
export async function draft(f: FormData) {
  await origin();
  const me = await user();
  if (me?.role !== 'editor') throw Error('Forbidden');
  const kind = str(f, 'kind', 20),
    slug = str(f, 'slug', 100),
    title = str(f, 'title', 180),
    summary = str(f, 'summary', 500),
    body = str(f, 'body', 20000),
    country = str(f, 'country', 2).toUpperCase() || null,
    category = str(f, 'category', 100) || null,
    affiliation = str(f, 'affiliation', 1000);
  let parent = str(f, 'parent', 20) || null;
  const companySlug = str(f, 'companySlug', 100);
  if (companySlug) {
    if (kind !== 'product' || parent)
      go('/admin', 'For a product, enter only the company slug or parent ID.');
    const [company] = await query(
      "SELECT id FROM records WHERE kind='company' AND status='published' AND slug=$1",
      [companySlug],
    );
    if (!company) go('/admin', 'No published company found for this product.');
    parent = company.id;
  }
  if (
    parent &&
    (kind === 'company' ||
      !/^[1-9]\d{0,17}$/.test(parent) ||
      !(
        await query(
          "SELECT id FROM records WHERE id=$1 AND status='published' AND kind='company'",
          [parent],
        )
      ).length)
  )
    go('/admin', 'Parent must be a published company.');
  if (['test', 'product'].includes(kind) && !parent)
    go('/admin', 'A published parent company is required.');
  let evidence: any;
  try {
    evidence = JSON.parse(str(f, 'evidence', 20000));
  } catch {
    go('/admin', 'Invalid evidence JSON.');
  }
  if (
    (category !== null && !categories.includes(category)) ||
    !Object.values(sections).some((s) => s.kind === kind) ||
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
    !title ||
    !summary ||
    body.length < 50 ||
    !affiliation ||
    !Array.isArray(evidence) ||
    !evidence.length ||
    evidence.length > 50 ||
    !evidence.every(
      (e) =>
        e &&
        typeof e.title === 'string' &&
        typeof e.url === 'string' &&
        /^https:\/\//.test(e.url) &&
        [
          'claim',
          'reviewed',
          'issuer-verified',
          'independent',
          'unresolved',
        ].includes(e.status),
    )
  )
    go('/admin', 'Invalid record or evidence.');
  await transaction(async (c) => {
    const r = await c.query(
      'INSERT INTO records(kind,slug,title,summary,body,country,category,affiliation,evidence,author_id,parent_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id',
      [
        kind,
        slug,
        title,
        summary,
        body,
        country,
        category,
        affiliation,
        JSON.stringify(evidence),
        me.id,
        parent,
      ],
    );
    await c.query(
      'INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)',
      [me.id, 'draft', 'record:' + r.rows[0].id],
    );
  });
  go('/admin', 'Draft saved. Separate reviewer approval required.');
}
export async function moderate(f: FormData) {
  await origin();
  const me = await user();
  if (me?.role !== 'reviewer') throw Error('Forbidden');
  const id = str(f, 'id', 20),
    type = str(f, 'type', 20),
    decision = str(f, 'decision', 20);
  if (
    !/^\d+$/.test(id) ||
    !['record', 'submission'].includes(type) ||
    !['publish', 'reject'].includes(decision)
  )
    throw Error('Invalid decision');
  if (decision === 'publish' && process.env.PUBLICATION_ENABLED !== 'true')
    go('/admin', 'Publication disabled pending governance launch gates.');
  await transaction(async (c) => {
    if(type==='submission') {
      const kind=await checkModeration(c,id,me.id);
      if(kind==='review' && f.get('reviewChecked')!=='on') throw Error('Confirm review integrity and evidence checks.');
    }
    if (decision === 'publish') {
      if (!disclosures().governance)
        throw Error('Governance approval required');
      const result = await c.query(
        type === 'record'
          ? 'SELECT kind,parent_id,COALESCE(parent_id,id) AS company FROM records WHERE id=$1 FOR UPDATE'
          : "SELECT s.kind,r.parent_id,COALESCE(r.parent_id,r.id) AS company FROM submissions s JOIN records r ON r.id=s.record_id WHERE s.id=$1 AND r.status='published' AND EXISTS(SELECT 1 FROM visible_records v WHERE v.id=r.id) FOR UPDATE",
        [id],
      );
      const target = result.rows[0];
      if (!target) throw Error('Missing record');
      if (target.parent_id) {
        const parent = await c.query(
          "SELECT id FROM records WHERE id=$1 AND status='published' AND kind='company' FOR SHARE",
          [target.parent_id],
        );
        if (!parent.rowCount)
          throw Error('A published parent company is required');
      }
      await eligible(c, me.id, target.company);
      if (
        type === 'record' &&
        (!str(f, 'reviewerCredit', 120) || f.get('independent') !== 'on')
      )
        throw Error('Independent credit required');
      if (type === 'record' && ['test', 'product'].includes(target.kind)) {
        if (f.get('reportChecked') !== 'on')
          throw Error('Sample report check required');
        await verifyReport(c, id, me.id);
      }
      if (type === 'submission' && target.kind === 'response') {
        const ref = str(f, 'representative', 64);
        if (!/^[-A-Za-z0-9_]{6,64}$/.test(ref))
          throw Error('Verify representative authority first');
        await c.query(
          "INSERT INTO moderation_checks(submission_id,reviewer_id,decision,reference) VALUES($1,$2,'representative',$3)",
          [id, me.id, ref],
        );
      }
    }
    const r =
      type === 'record'
        ? await c.query(
            "UPDATE records SET status=$1,reviewer_id=$2,author_credit=(SELECT display_name FROM accounts WHERE id=records.author_id),reviewer_credit=$4,published_at=CASE WHEN $1='published' THEN now() ELSE NULL END,updated_at=now() WHERE id=$3 AND author_id<>$2 AND status='draft' RETURNING id",
            [
              decision === 'publish' ? 'published' : 'withdrawn',
              me.id,
              id,
              str(f, 'reviewerCredit', 120),
            ],
          )
        : await c.query(
            "UPDATE submissions SET status=$1,moderator_id=$2 WHERE id=$3 AND account_id<>$2 AND status='pending' RETURNING id",
            [decision === 'publish' ? 'published' : 'rejected', me.id, id],
          );
    if (!r.rowCount) throw Error('No eligible record');
    if (type === 'submission')
      await c.query(
        'UPDATE records SET updated_at=now() WHERE id=(SELECT record_id FROM submissions WHERE id=$1)',
        [id],
      );
    await c.query(
      'INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)',
      [me.id, decision, type + ':' + id],
    );
  });
  go('/admin', 'Moderation decision saved.');
}

export async function stopSharing(f: FormData) {
  await origin();
  const me = await user();
  if (!me) redirect('/account');
  const id = str(f, 'id', 20);
  if (!/^[1-9][0-9]{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n)
    throw Error('Invalid review');
  await query(
    "UPDATE submissions SET share_text=false WHERE id=$1 AND account_id=$2 AND kind='review' AND share_text",
    [id, me.id],
  );
  go('/account', 'Sharing preference saved.');
}
