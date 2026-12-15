import { redirect } from 'next/navigation';
import { translations } from '../../../lib/languages';
import Link from 'next/link';
import { user } from '../../../lib/auth';
import { query } from '../../../lib/db';
import { guides } from '../../../lib/guides';
import { guideDigest } from '../../../lib/guide-publication';
import { submitGuide, decideGuide } from './actions';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Educational content approval',
  robots: { index: false, follow: false },
};
export default async function Page() {
  const me = await user();
  if (!me || me.role === 'consumer') redirect('/account');
  const rows = await query(
    'SELECT * FROM guide_reviews WHERE digest=ANY($1::text[])',
    [[...guides, ...translations].map((g) => guideDigest(g))],
  );
  const current = [...guides, ...translations].map((g) => ({
    g,
    r: rows.find((r) => r.slug === g.slug && r.digest === guideDigest(g)),
  }));
  return (
    <>
      <h1>Educational content approval</h1>
      <p>
        Review the exact current revision. Approval requires a separate
        qualified reviewer, source checks, conflict disclosure and publication
        permission. Publication is{' '}
        {process.env.PUBLICATION_ENABLED === 'true' ? 'enabled' : 'disabled'}.
      </p>
      <Link href="/admin">Editorial workspace</Link>
      <p>
        {current.filter((x) => x.r?.status === 'approved').length} approved
        revisions · {current.filter((x) => x.r?.status === 'pending').length}{' '}
        pending · {current.filter((x) => !x.r).length} not submitted
      </p>
      {me.role === 'editor' && (
        <form action={submitGuide}>
          <h2>Submit guide for review</h2>
          <label>
            Guide
            <select name="slug" required>
              <option value="">Select</option>
              {current
                .filter((x) => !x.r)
                .map(({ g }) => (
                  <option key={g.slug} value={g.slug}>
                    {g.title}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Source, applicability, technical checks and limitations
            <textarea name="notes" required minLength={80} />
          </label>
          <label>
            <span>
              <input
                style={{ width: 'auto' }}
                type="checkbox"
                name="sources"
                required
              />{' '}
              Checked primary sources and relevant scope
            </span>
          </label>
          <label>
            <span>
              <input
                style={{ width: 'auto' }}
                type="checkbox"
                name="conflicts"
                required
              />{' '}
              Disclosed relevant conflicts and affiliations
            </span>
          </label>
          <button>Submit exact revision</button>
        </form>
      )}
      <h2>Guide register</h2>
      {current.map(({ g, r }) => (
        <article key={g.slug}>
          <h3>
            <Link
              href={
                'locale' in g ? '/languages/' + g.locale : '/guides/' + g.slug
              }
            >
              {g.title}
            </Link>
          </h3>
          <p>
            {r?.status ?? 'Not submitted'} · revision{' '}
            {guideDigest(g).slice(0, 12)}
          </p>
          {r && (
            <>
              <p>{r.source_notes}</p>
              <p>{r.review_notes}</p>
              {me.role === 'reviewer' &&
                String(r.editor_id) !== String(me.id) &&
                ['pending', 'approved'].includes(r.status) && (
                  <form action={decideGuide}>
                    <input name="id" type="hidden" value={r.id} />
                    <label>
                      Review rationale
                      <textarea name="notes" minLength={40} required />
                    </label>
                    <label>
                      Public reviewer credit (consented, real identity or
                      accountable editorial role)
                      <input name="credit" maxLength={150} />
                    </label>
                    {r.status === 'pending' && (
                      <>
                        <label>
                          <span>
                            <input
                              style={{ width: 'auto' }}
                              type="checkbox"
                              name="technical"
                            />{' '}
                            Technical scope and safety checked by qualified
                            reviewer
                          </span>
                        </label>
                        <label>
                          <span>
                            <input
                              style={{ width: 'auto' }}
                              type="checkbox"
                              name="independence"
                            />{' '}
                            Independence and source checks confirmed
                          </span>
                        </label>
                        {'locale' in g && (
                          <label>
                            <input type="checkbox" name="native" /> A fluent
                            reviewer verified the translation against the source
                            and the equivalent checklist in other languages.
                          </label>
                        )}
                        <button name="decision" value="approved">
                          Approve
                        </button>
                        <button name="decision" value="rejected">
                          Reject
                        </button>
                      </>
                    )}
                    {r.status === 'approved' && (
                      <button name="decision" value="revoked">
                        Revoke approval
                      </button>
                    )}
                  </form>
                )}
            </>
          )}
        </article>
      ))}
    </>
  );
}
