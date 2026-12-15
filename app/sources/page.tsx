import Link from 'next/link';
import sources from '../../content/authority-sources.json';
export const metadata = {
  title: 'Official regulatory research sources',
  description:
    'Official authority links for fragrance and cosmetic research, with defined scope and limitations.',
  alternates: { canonical: '/sources' },
};
export default function Page() {
  return (
    <>
      <h1>Official regulatory research sources</h1>
      <p>
        Starting points for jurisdiction-specific checks, not legal advice or
        completed compliance assessments. Product classification and current
        local rules must be verified for each transaction.
      </p>
      <div className="grid">
        {sources.map((s) => (
          <article key={s.region}>
            <h2>
              {s.region} — {s.authority}
            </h2>
            <p>{s.scope}</p>
            <p>Source checked {s.observed}</p>
            <a href={s.url} rel="noreferrer">
              Official source
            </a>
          </article>
        ))}
      </div>
      <Link href="/industry-associations">Industry association references</Link>{' '}
      · <Link href="/coverage">Global coverage</Link>
    </>
  );
}
