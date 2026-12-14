import { notFound } from 'next/navigation';
import Link from 'next/link';
import { section } from '../../../lib/catalog';
import { query } from '../../../lib/db';
import { user } from '../../../lib/auth';
import { submitExperience } from '../../actions';
export const dynamic = 'force-dynamic';
type Props = {
  params: Promise<{ section: string; slug: string }>;
  searchParams: Promise<{ message?: string }>;
};
async function record(p: Awaited<Props['params']>) {
  const s = section(p.section);
  if (!s) notFound();
  return (
    await query(
      "SELECT id,slug,title,summary,body,country,category,affiliation,evidence,published_at, (SELECT c.slug FROM records c WHERE c.id=records.parent_id AND c.kind='company' AND c.status='published') AS company_slug FROM records WHERE kind=$1 AND slug=$2 AND status='published'",
      [s.kind, p.slug],
    )
  )[0];
}
export async function generateMetadata({ params }: Props) {
  try {
    const p = await params;
    const r = await record(p);
    return r
      ? { title: r.title, description: r.summary, alternates:{canonical:'/'+p.section+'/'+r.slug} }
      : { title: 'Not found', robots: { index: false } };
  } catch {
    return { title: 'Research unavailable', robots: { index: false } };
  }
}
export default async function Detail({ params, searchParams }: Props) {
  const p = await params;
  const r = await record(p);
  if (!r) notFound();
  const assessment =
    p.section === 'companies'
      ? (
          await query(
            "SELECT score,coverage,result_status,published_at FROM assessments WHERE company_id=$1 AND status='published'",
            [r.id],
          )
        )[0]
      : null;
  const me = await user();
  const messages = await query(
    "SELECT s.kind,s.rating,s.body,s.purchase_status,s.created_at,a.display_name FROM submissions s JOIN accounts a ON a.id=s.account_id WHERE s.record_id=$1 AND s.status='published' ORDER BY s.created_at DESC LIMIT 100",
    [r.id],
  );
  return (
    <>
      <Link href={'/' + p.section}>Back to directory</Link>
      <h1>{r.title}</h1>
      <p>{r.summary}</p>
      <p className="muted">
        Published {new Date(r.published_at).toISOString().slice(0, 10)} ·{' '}
        {r.country} · {r.category}
      </p>
      {p.section === 'companies' && (
        <div className="notice">
          <strong>FRL Trust Index: {assessment?.score ?? 'Not rated'}</strong>
          <p>
            {assessment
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
        <h2>Affiliations and conflicts</h2>
        <p>{r.affiliation}</p>
        <h2>Evidence references</h2>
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
        messages.map((m, i) => (
          <article key={i}>
            <strong>
              {m.display_name} · {m.kind}
            </strong>
            <p>
              {m.rating ? m.rating + '/5 · ' : ''}
              {m.purchase_status === 'verified'
                ? 'Purchase verified'
                : 'Purchase not verified'}
            </p>
            <p>{m.body}</p>
          </article>
        ))
      ) : (
        <p>No moderated submissions yet.</p>
      )}
      <h2>Share your experience or request a correction</h2>
      {(await searchParams).message && (
        <p role="status">{(await searchParams).message}</p>
      )}
      {me ? (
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
        <Link href="/account">Create an account or sign in</Link>
      )}
    </>
  );
}
