import followup from '../../../content/source-followup.json';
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
  const history = await query(
    'SELECT review_id,decision,notes,credit,source_checks,decided_at FROM guide_decisions WHERE review_id=ANY($1::bigint[]) ORDER BY id DESC',
    [rows.map(r => r.id)],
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
          {current.filter(x => !x.r).map(({g}) => (
            <input key={g.slug} type="hidden" name={'revision-' + g.slug} value={guideDigest(g)} />
          ))}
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
      <details>
        <summary>References for independent scope review ({followup.urls.length})</summary>
        <p>On {followup.checkedOn} the original access flags were revisited using publisher pages and specific documents. Check each source, edition and claim independently before approval.</p>
        <ul>
          {followup.urls.map(url => (
            <li key={url}>
              <a href={url} target="_blank" rel="noreferrer">{new URL(url).hostname} · {guides.find(g => g.sources.some(s => s.url === url))?.sources.find(s => s.url === url)?.title}</a>
              <p>{followup.checks.find(item => item.url === url)?.note}</p>
              <ul>{guides.filter(g => g.sources.some(s => s.url === url)).map(g => (
                <li key={g.slug}><a href={'#guide-' + g.slug}>{g.title}</a></li>
              ))}</ul>
            </li>
          ))}
        </ul>
      </details>
      <h2>Guide register</h2>
      {current.map(({ g, r }) => (
        <article id={'guide-' + g.slug} key={g.slug}>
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
              {history.filter(h => h.review_id === r.id).map(h => (
                <details key={h.decision}>
                  <summary>{h.decision} · {h.decided_at.toISOString().slice(0,10)} · {h.credit}</summary>
                  <p>{h.notes}</p>
                  {h.source_checks.map((s: {url:string;role:string;note:string}) => (
                    <p key={s.url}>{s.role} · {s.url} · {s.note}</p>
                  ))}
                </details>
              ))}
              {!history.some(h => h.review_id === r.id) && <p>{r.review_notes}</p>}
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
                        {'sources' in g && (
                          <fieldset>
                            <legend>Source checks for approval</legend>
                            <p>Identify a supporting passage, product scope and jurisdiction. Label community discussions as anecdotes. Keep private details out of these notes. You can reject a draft without completing these fields.</p>
                            {g.sources.map((s, i) => (
                              <div key={s.url}>
                                <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                                {followup.urls.includes(s.url) && <strong> · Verify access manually</strong>}
                                <label>Role of reference {i+1}
                                  <select name={'role-' + i} defaultValue="">
                                    <option value="">Select a role</option>
                                    <option value="support">Direct support</option>
                                    <option value="background">Background only</option>
                                    <option value="anecdote">Anecdote only</option>
                                  </select>
                                </label>
                                <label>Passage, claim and limits for reference {i+1} (30–800 characters)
                                  <textarea name={'scope-' + i} maxLength={800} />
                                </label>
                              </div>
                            ))}
                          </fieldset>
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
