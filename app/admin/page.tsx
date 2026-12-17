import { queue, type Filters } from './queue';
import { signalColumns } from '../../lib/moderation-cases.mjs';
import { redirect } from 'next/navigation';
import { user } from '../../lib/auth';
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
  searchParams: Promise<Filters>;
}) {
  const me = await user();
  if (!me || me.role === 'consumer') redirect('/account');
  const p = await searchParams;
  const { items: rows, nav: draftNav } = await queue(
    '/admin',
    p,
    'drafts',
    'drafts',
    "SELECT id,title,summary,body,affiliation,evidence,author_id,kind,slug,parent_id, (SELECT to_jsonb(i)||jsonb_build_object('batch',s.batch,'proof',s.private_reference,'acquisition',s.acquisition,'sample_code',s.sample_code,'acquired',s.acquired_on,'product',p.title) FROM investigation_reports i JOIN samples s ON s.id=i.sample_id JOIN records p ON p.id=s.product_id WHERE i.record_id=records.id) AS sample_report, (SELECT c.title || ' /companies/' || c.slug FROM records c WHERE c.id=records.parent_id AND c.kind='company' AND c.status='published') AS parent_company FROM records WHERE status='draft' ORDER BY created_at DESC,id DESC",
  );
  const { items: pending, nav: pendingNav } =
    me.role === 'reviewer'
      ? await queue(
          '/admin',
          p,
          'submissions',
          'submissions',
          `SELECT s.id,s.kind,s.rating,s.body,s.share_text,s.account_id,r.title,${signalColumns} FROM submissions s JOIN records r ON r.id=s.record_id WHERE s.status='pending' ORDER BY s.created_at,s.id`,
        )
      : { items: [], nav: null };
  return (
    <>
      <h1>Editorial workspace</h1>
      <p>
        <a href="/admin/readiness">Launch readiness</a>
      </p>
      <a href="/admin/metrics">Aggregate measurements</a> ·{' '}
      {me.role === 'reviewer' && (
        <><a href="/admin/decisions">Corrections, withdrawals and verification</a> · <a href="/admin/cases">Review integrity and disputes</a></>
      )}
      <p>
        <a href="/admin/content">Educational content approval</a> ·{' '}
        <a href="/admin/leads">Company research leads</a> · <a href="/admin/catalogue">Entity and product catalogue</a>
      </p>
      <p>
        <a href="/admin/backlog">Research collection backlog</a> ·{' '}
        <a href="/admin/evidence">Private source evidence register</a> ·{' '}
        <a href="/admin/vault">Encrypted evidence vault</a> · <a href="/admin/providers">Provider permissions</a>
      </p>
      <p>
        <a href="/admin/research">Sample custody and credibility assessments</a> ·{' '}
        <a href="/admin/measurements">Laboratory measurements</a>
      </p>
      <p>
        Role: {me.role}. Publication is{' '}
        {process.env.PUBLICATION_ENABLED === 'true'
          ? 'enabled'
          : 'disabled pending governance review'}
        .
      </p>
      {p.message && <p role="status">{p.message}</p>}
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
            ID. For a lab report, enter the numeric company ID. Both report
            types require a sample in Research operations.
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
      <h2 id="drafts">Draft queue</h2>
      {draftNav}
      {rows.map((r) => (
        <article key={r.id}>
          <h3>{r.title}</h3>
          <p>
            #{r.id} · {r.kind} · {r.slug}
          </p>
          {r.kind === 'product' && (
            <p>
              Company for embeds ·{' '}
              {r.parent_company ?? 'No published company. Embeds unavailable.'}
            </p>
          )}
          {['product', 'test'].includes(r.kind) &&
            (r.sample_report ? (
              <details>
                <summary>Sample, private proof reference and report</summary>
                <pre>{JSON.stringify(r.sample_report, null, 2)}</pre>
              </details>
            ) : (
              <p>Attach a report in Research operations before release.</p>
            ))}
          <p>{r.summary}</p>
          <pre>{r.body}</pre>
          <p>{r.affiliation}</p>
          <pre>{JSON.stringify(r.evidence, null, 2)}</pre>
          {me.role === 'reviewer' && String(r.author_id) !== String(me.id) && (
            <form action={moderate}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="type" value="record" />
              {r.sample_report && (
                <label>
                  <span>
                    <input type="checkbox" name="reportChecked" /> I checked the
                    sample, acquisition evidence, custody, provider, results and
                    public redactions.
                  </span>
                </label>
              )}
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
          <h2 id="submissions">Pending submissions</h2>
          {pendingNav}
          {pending.map((r) => (
            <article key={r.id}>
              <h3>
                {r.title} · {r.kind}
              </h3>
              <p>{r.body}</p>
              <p>{r.rating ?? 'No rating'}</p>
              <p><a href={'/admin/cases?id='+r.id}>Inspect private case</a>{r.kind==='review'&&` · Identical text: ${r.duplicate_text} other accounts · ${r.window_count} reviews in the 48-hour window (prompts only)`}</p>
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
                  {r.kind==='review'&&<label><input type="checkbox" name="reviewChecked" required/> I reviewed the integrity prompts, context and original evidence; signals alone do not prove fraud.</label>}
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
