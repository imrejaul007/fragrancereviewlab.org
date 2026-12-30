import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  findGuide,
  guides,
  countryForGuide,
  guideCountryNames,
} from '../../../lib/guides';
import { absolute } from '../../../lib/site.mjs';
import { pageMeta, publisher } from '../../../lib/metadata';
import { approvedGuide, approvedGuides } from '../../../lib/guide-publication';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const g = findGuide((await params).slug);
  const approved = g ? await approvedGuide(g.slug) : null;
  return g
    ? {
        ...pageMeta('/guides/' + g.slug, g.title, g.summary),
        robots: { index: Boolean(approved), follow: true },
      }
    : { title: 'Guide not found', robots: { index: false } };
}
export default async function Page({ params }: Props) {
  const g = findGuide((await params).slug);
  if (!g) notFound();
  const current = await approvedGuides();
  const approval = current.find((a) => a.slug === g.slug);
  const group = guides.filter((x) => x.category === g.category);
  const pos = group.indexOf(g);
  const related = [...group.slice(pos + 1), ...group.slice(0, pos)]
    .filter((x) => !approval || current.some((a) => a.slug === x.slug))
    .slice(0, 4);
  const country = countryForGuide(g.slug);
  const schema = approval
    ? {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: g.title,
        description: g.summary,
        mainEntityOfPage: absolute('/guides/' + g.slug),
        dateModified: approval.reviewedAt,
        inLanguage: 'en',
        publisher,
        author: publisher,
        datePublished: approval.reviewedAt,
        citation: g.sources.map((s) => s.url),
      }
    : null;
  return (
    <>
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
          }}
        />
      )}
      <Link href="/guides">All research guides</Link>
      <p>Prepared by Fragrance Review Lab</p>
      <p className="eyebrow">
        {g.category} ·{' '}
        {approval ? 'Approved educational guide' : 'Educational draft'}
      </p>
      <h1>{g.title}</h1>
      {country && (
        <p>
          Explore evidence for {guideCountryNames.of(country)}:{' '}
          <Link href={'/markets/' + country.toLowerCase()}>
            Country research profile and buyer tools
          </Link>
        </p>
      )}
      <div className="notice">
        <strong>{g.summary}</strong>
      </div>
      <p className="muted">
        Version {g.version} · Updated {g.updated} ·{' '}
        {approval
          ? 'Reviewed ' +
            approval.reviewedAt.slice(0, 10) +
            ' · ' +
            approval.reviewerCredit
          : 'Technical/editorial approval pending'}
      </p>
      <article className="reading">
        <h2 id="answer">{g.question}</h2>
        <p>{g.answer}</p>
        <nav aria-label="In this guide"><a href="#checks">What to check</a><a href="#limits">Limitations</a><a href="#references">Sources</a><Link href="/buyer-checklist">Buyer checklist</Link></nav>
        <h2 id="checks">What to check</h2>
        <p>{g.method}</p>
        <h2 id="limits">Limitations and safeguards</h2>
        <p>{g.limits}</p>
        <h2 id="references">Reference sources</h2>
        {g.sources.length ? (
          <ul>
            {g.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} rel="noreferrer">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            Proposed practical checklist; external subject-matter source review
            pending.
          </p>
        )}
      </article>
      {related.length > 0 && <h2>Related guides</h2>}
      <div className="grid">
        {related.map((x) => (
          <Link className="panel" key={x.slug} href={'/guides/' + x.slug}>
            {x.title} ·{' '}
            {current.some((a) => a.slug === x.slug) ? 'Reviewed' : 'Draft'}
          </Link>
        ))}
      </div>
      <Link href="/research-protocols">Research reporting templates</Link> ·{' '}
      <Link href="/methodology">Research methodology</Link> ·{' '}
      <Link href="/governance">Governance and independence</Link>
    </>
  );
}

