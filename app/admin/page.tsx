import { redirect } from 'next/navigation';
import { user } from '../../lib/auth';
import { query } from '../../lib/db';
import { sections, categories } from '../../lib/catalog';
import { draft, moderate } from '../actions';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Editorial workspace',
  robots: { index: false, follow: false },
};
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const me = await user();
  if (!me || me.role === 'consumer') redirect('/account');
  const rows = await query(
    "SELECT id,title,summary,body,affiliation,evidence,author_id,kind,slug,parent_id, (SELECT c.title || ' /companies/' || c.slug FROM records c WHERE c.id=records.parent_id AND c.kind='company' AND c.status='published') AS parent_company FROM records WHERE status='draft' ORDER BY created_at DESC LIMIT 100",
  );
  const pending =
    me.role === 'reviewer'
      ? await query(
          "SELECT s.id,s.kind,s.rating,s.body,s.share_text,s.account_id,r.title FROM submissions s JOIN records r ON r.id=s.record_id WHERE s.status='pending' ORDER BY s.created_at LIMIT 100",
        )
      : [];
  return (
    <>
      <h1>Editorial workspace</h1>
      <a href="/admin/metrics">Aggregate measurements</a> ·{' '}
      {me.role === 'reviewer' && (
        <a href="/admin/decisions">Corrections, withdrawals and verification</a>
      )}
      <p>
        <a href="/admin/content">Educational content approval</a> ·{' '}
        <a href="/admin/leads">Company research leads</a>
      </p>
      <p>
        <a href="/admin/backlog">Research collection backlog</a>
      </p>
      <p>
        <a href="/admin/research">Sample custody and credibility assessments</a>
      </p>
      <p>
        Role: {me.role}. Publication is{' '}
        {process.env.PUBLICATION_ENABLED === 'true'
          ? 'enabled'
          : 'disabled pending governance review'}
        .
      </p>
      {(await searchParams).message && (
        <p role="status">{(await searchParams).message}</p>
      )}
      {me.role === 'editor' && (
        <form action={draft}>
          <h2>Create research draft</h2>
          <p>Your staff display name will be the published author credit.</p>
          <label>
            Category
            <select name="category">
              <option value="">Uncategorized</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Type
            <select name="kind">
              {Object.values(sections).map((s) => (
                <option key={s.kind} value={s.kind}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
          {['slug', 'title', 'summary', 'country', 'parent', 'affiliation'].map(
            (k) => (
              <label key={k}>
                {k}
                <input
                  name={k}
                  required={!['country', 'category', 'parent'].includes(k)}
                />
              </label>
            ),
          )}
          <p>
            <label>
              Company slug for product embeds
              <input
                name="companySlug"
                maxLength={100}
                placeholder="Published company slug"
              />
            </label>
            For a product, enter the company slug instead of the numeric parent
            ID. Check the association before approval.
          </p>
          <label>
            Research findings
            <textarea name="body" minLength={50} required />
          </label>
          <label>
            Public evidence references (JSON array)
            <textarea
              name="evidence"
              placeholder={
                '[{"title":"Source title","url":"https://example.org","status":"reviewed"}]'
              }
              required
            />
          </label>
          <button>Save draft</button>
        </form>
      )}
      <h2>Draft queue</h2>
      {rows.map((r) => (
        <article key={r.id}>
          <h3>{r.title}</h3>
          <p>
            {r.kind} · {r.slug}
          </p>
          {r.kind === 'product' && (
            <p>
              Company for embeds ·{' '}
              {r.parent_company ?? 'No published company. Embeds unavailable.'}
            </p>
          )}
          <p>{r.summary}</p>
          <pre>{r.body}</pre>
          <p>{r.affiliation}</p>
          <pre>{JSON.stringify(r.evidence, null, 2)}</pre>
          {me.role === 'reviewer' && String(r.author_id) !== String(me.id) && (
            <form action={moderate}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="type" value="record" />
              <label>
                Public reviewer credit
                <input name="reviewerCredit" />
              </label>
              <label>
                <input type="checkbox" name="independent" /> I verified sources
                and have no conflict.
              </label>
              <button name="decision" value="publish">
                Approve and publish
              </button>
              <button name="decision" value="reject">
                Reject
              </button>
            </form>
          )}
        </article>
      ))}
      {me.role === 'reviewer' && (
        <>
          <h2>Pending submissions</h2>
          {pending.map((r) => (
            <article key={r.id}>
              <h3>
                {r.title} · {r.kind}
              </h3>
              <p>{r.body}</p>
              <p>{r.rating ?? 'No rating'}</p>
              {r.share_text && (
                <p className="notice">
                  The author allows this review text on other sites. Check it
                  for private details before publishing.
                </p>
              )}
              {String(r.account_id) !== String(me.id) && (
                <form action={moderate}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="type" value="submission" />
                  {r.kind === 'response' && (
                    <label>
                      Verified representative case reference
                      <input name="representative" />
                    </label>
                  )}
                  <button name="decision" value="publish">
                    Publish
                  </button>
                  <button name="decision" value="reject">
                    Reject
                  </button>
                </form>
              )}
            </article>
          ))}
        </>
      )}
    </>
  );
}
