import { pageMeta, jsonLd, publisher } from '../../../lib/metadata';
import { absolute } from '../../../lib/site.mjs';
import { communityOpen, contact } from '../../../lib/accounts';
import { cache } from 'react';
import { credibility, publicRecord } from '../../../lib/records';
import { positivePage } from '../../../lib/terms.mjs';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { section } from '../../../lib/catalog';
import { query } from '../../../lib/db';
import { user } from '../../../lib/auth';
import { submitExperience } from '../../actions';
export const dynamic = 'force-dynamic';
type Props = {
  params: Promise<{ section: string; slug: string }>;
  searchParams: Promise<{ message?: string; page?: string }>;
};
const record = cache(async (key: string, slug: string) => {
  const s = section(key);
  return s ? publicRecord(s.kind, slug) : null;
});
export async function generateMetadata({ params, searchParams }: Props) {
  try {
    const p = await params;
    const r = await record(p.section, p.slug);
    return r
      ? {
          ...pageMeta('/' + p.section + '/' + r.slug, r.title, r.summary),
          ...((await searchParams).message || (await searchParams).page
            ? { robots: { index: false, follow: true } } : {}),
        }
      : { title: 'Not found', robots: { index: false } };
  } catch {
    return { title: 'Research unavailable', robots: { index: false } };
  }
}
export default async function Detail({ params, searchParams }: Props) {
  const p = await params;
  const r = await record(p.section, p.slug);
  if (!r) notFound();
  const assessment =
    p.section === 'companies' ? await credibility(r.slug) : null;
  const { report, changes } = r;
  const page = positivePage((await searchParams).page);
  const me = await user();
  const messages = await query(
    "SELECT s.kind,s.rating,s.body,s.purchase_status,s.created_at,a.display_name FROM submissions s JOIN accounts a ON a.id=s.account_id WHERE s.record_id=$1 AND s.status='published' ORDER BY s.id DESC LIMIT 21 OFFSET $2",
    [r.id, (page - 1) * 20],
  );
  if (page > 1 && !messages.length) notFound();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { name: 'Home', item: absolute('/') },
              {
                name: section(p.section)?.title,
                item: absolute('/' + p.section),
              },
              { name: r.title, item: absolute('/' + p.section + '/' + r.slug) },
            ].map((x, i) => ({ ...x, '@type': 'ListItem', position: i + 1 })),
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            '@type': report ? 'Report' : 'WebPage',
            '@id': r.url + '#record',
            url: r.url,
            name: r.title,
            description: r.summary,
            datePublished: r.published_at,
            dateModified: r.updated_at,
            publisher,
            inLanguage: 'en',
            ...(report ? { reportNumber: String(r.id) } : {}),
            citation: r.evidence
              .filter((ref: { status: string }) =>
                ref && ['reviewed','issuer-verified','independent'].includes(ref.status))
              .map((ref: { url: string }) => ref.url),
          }),
        }}
      />
      <Link href="/">Home</Link> /{' '}
      <Link href={'/' + p.section}>{section(p.section)?.title}</Link> /{' '}
      {r.title}
      <h1>{r.title}</h1>
      {r.author_credit && (
        <p>
          By {r.author_credit} · Reviewed by {r.reviewer_credit}
        </p>
      )}
      {changes.map((c: { changed_at: string; public_note: string }, i: number) => (
        <p className="notice" key={i}>
          Correction · {c.changed_at.slice(0, 10)} ·{' '}
          {c.public_note}
        </p>
      ))}
      <p>{r.summary}</p>
      <p className="muted">
        Published {new Date(r.published_at).toISOString().slice(0, 10)} ·{' '}
        {r.country} · {r.category}
      </p>
      {p.section === 'companies' && (
        <div className="notice">
          {assessment?.criteria && (
            <details>
              <summary>
                Decision and supporting evidence ·{' '}
                {assessment.published_at.toISOString().slice(0, 10)}
              </summary>
              {Object.entries(assessment.criteria).map(
                ([name, item]: [string, any]) => {
                  const doc = assessment.sources.find(
                    (x: any) => x.id === item.evidenceId,
                  );
                  return (
                    <p key={name}>
                      {name} · {item.score}/100 · {item.rationale}{' '}
                      {doc && <a href={doc.url}>{doc.title}</a>}
                    </p>
                  );
                },
              )}
            </details>
          )}
          <strong>FRL Trust Index: {assessment?.score ?? 'Not rated'}</strong>
          <p>
            {assessment?.published_at
              ? 'Evidence coverage: ' +
                assessment.coverage +
                '% · ' +
                assessment.result_status
              : 'No published assessment. Absence of evidence is not a negative finding.'}
          </p>
        </div>
      )}
      <article>
        <h2>Research findings</h2>
        <pre>{r.body}</pre>
        {report && (
          <section>
            <h2>Sample and evaluation</h2>
            <p>
              {report.sku} · Batch {report.batch} ·{' '}
              {report.acquisition.replaceAll('_', ' ')} on {report.acquired_on}
            </p>
            <p>
              Evaluated by {report.provider} on {report.performed_on}
            </p>
            <dl>
              <dt>Method and controls</dt>
              <dd>{report.method}</dd>
              <dt>Observations</dt>
              <dd>{report.observations}</dd>
              <dt>Limitations</dt>
              <dd>{report.limitations}</dd>
              <dt>Funding and selection</dt>
              <dd>{report.funding}</dd>
            </dl>
          </section>
        )}
        <h2>Affiliations and conflicts</h2>
        <p>{r.affiliation}</p>
        <h2>Evidence references</h2>
        <p><a href={r.dataUrl}>Read this record as JSON</a> · <Link href="/corrections">Correction history</Link></p>
        {r.company_slug && <p><Link href={'/companies/'+r.company_slug}>View the related company</Link></p>}
        <ul>
          {r.evidence.map((e: any, i: number) => (
            <li key={i}>
              {e.title} — {e.status} —{' '}
              <a href={e.url} rel="nofollow noreferrer">
                {e.url}
              </a>
            </li>
          ))}
        </ul>
      </article>
      <h2>Community submissions</h2>
      {p.section === 'companies' && (
        <Link href={{ pathname: '/business', query: { company: r.slug } }}>
          Embed company reviews
        </Link>
      )}
      {p.section === 'products' && r.company_slug && (
        <Link
          href={{
            pathname: '/business',
            query: { company: r.company_slug, product: r.slug },
          }}
        >
          Embed product reviews
        </Link>
      )}
      {messages.length ? (
        messages.slice(0, 20).map((m, i) => (
          <article key={i}>
            <strong>
              {m.display_name} · {m.kind}
            </strong>
            <p>
              {m.rating ? m.rating + '/5 · ' : ''}
              {m.kind === 'response'
                ? 'Representative verified'
                : m.kind !== 'review'
                  ? ''
                  : m.purchase_status === 'verified'
                    ? 'Purchase verified'
                    : 'Purchase not verified'}
            </p>
            <p>{m.body}</p>
          </article>
        ))
      ) : (
        <p>No moderated submissions yet.</p>
      )}
      <nav aria-label="Community pages">
        {page > 1 && <Link href={'?page=' + (page - 1)}>Previous</Link>}
        {messages.length > 20 && <Link href={'?page=' + (page + 1)}>Next</Link>}
      </nav>
      <h2>Share your experience or request a correction</h2>
      {(await searchParams).message && (
        <p role="status">{(await searchParams).message}</p>
      )}
      {contact() && (
        <p>
          <a href={'mailto:' + contact()}>
            Request a correction or right of reply
          </a>
        </p>
      )}
      {!communityOpen() ? (
        <p>Online submissions are currently closed.</p>
      ) : me?.verified_at ? (
        <form action={submitExperience}>
          <input type="hidden" name="id" value={r.id} />
          <input
            type="hidden"
            name="returnTo"
            value={'/' + p.section + '/' + p.slug}
          />
          <label>
            Submission type
            <select name="kind">
              <option value="review">Firsthand review</option>
              <option value="response">
                Company reply requiring representative verification
              </option>
              <option value="complaint">Complaint</option>
              <option value="correction">Correction request</option>
            </select>
          </label>
          <label>
            Rating (reviews only)
            <select name="rating">
              {[5, 4, 3, 2, 1].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Experience
            <textarea name="body" minLength={30} maxLength={3000} required />
          </label>
          <label>
            <span>
              <input
                style={{ width: 'auto' }}
                type="checkbox"
                name="attest"
                required
              />{' '}
              I confirm this is genuine and contains no private information.
            </span>
          </label>{' '}
          {['companies', 'products'].includes(p.section) && (
            <>
              <p className="muted">
                Published ratings count toward the public average on other
                websites. Sharing your review text is optional.
              </p>
              <label>
                <span>
                  <input
                    style={{ width: 'auto' }}
                    type="checkbox"
                    name="shareText"
                  />{' '}
                  Allow other websites to display my published review text,
                  rating, purchase verification status and submission date
                  without my profile name. I can stop future sharing in my
                  account.
                </span>
              </label>
            </>
          )}
          <button>Submit for moderation</button>
        </form>
      ) : (
        <Link href="/account">Sign in and verify your account</Link>
      )}
    </>
  );
}
