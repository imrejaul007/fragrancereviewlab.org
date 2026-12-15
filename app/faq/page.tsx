import { paginate } from '../../lib/paginate';
import Link from 'next/link';
import { searchGuides } from '../../lib/guides';
import { approvedGuides } from '../../lib/guide-publication';
import { jsonLd } from '../../lib/metadata';
import { absolute } from '../../lib/site.mjs';
import { cache } from 'react';
const approved = cache(approvedGuides);
type Props = {
  searchParams: Promise<{ q?: string; drafts?: string; page?: string }>;
};
export async function generateMetadata({ searchParams }: Props) {
  const p = await searchParams;
  return {
    title: 'Fragrance testing and supplier FAQ',
    description:
      'Answers on fragrance testing, technical documents and supplier checks, with sources and review status.',
    robots: {
      index: (await approved()).length > 0 && !p.q && !p.drafts && !p.page,
      follow: true,
    },
    alternates: { canonical: '/faq' },
  };
}
export default async function Page({ searchParams }: Props) {
  const p = await searchParams,
    q = typeof p.q === 'string' ? p.q.slice(0, 100) : '';
  const current = await approved(),
    ids = new Set(current.map((g) => g.slug)),
    draft = !current.length || p.drafts === '1';
  const rows = searchGuides(q).filter(g => ids.has(g.slug) !== draft);
  const { items, nav } = paginate(rows, p.page, '/faq', {
    q,
    drafts: p.drafts === '1' ? '1' : '',
  });
  return (
    <>
      {!draft && !q && !p.page && !p.drafts && items.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            url: absolute('/faq'),
            mainEntity: items.map(g => ({
              '@type': 'Question', name: g.question,
              acceptedAnswer: {
                '@type': 'Answer', text: g.answer,
                url: absolute('/guides/' + g.slug),
              },
            })),
          }),
        }} />
      )}
      <h1>Fragrance product and supplier questions</h1>
      <p>
        {draft
          ? 'Educational drafts awaiting technical review.'
          : 'Answers from approved guides.'}{' '}
        {rows.length} results.
      </p>
      {current.length > 0 && (
        <Link href={draft ? '/faq' : '/faq?drafts=1'}>
          {draft ? 'Reviewed answers' : 'Browse pending drafts'}
        </Link>
      )}
      <form className="inline">
        {p.drafts === '1' && <input type="hidden" name="drafts" value="1" />}
        <input name="q" aria-label="Search questions" defaultValue={q} />
        <button>Search</button>
      </form>
      {!rows.length && (
        <p data-empty="">No matching questions. Try a shorter phrase.</p>
      )}
      {items.map((g) => (
        <article key={g.slug}>
          <h2>{g.question}</h2>
          <p>{g.answer}</p>
          <Link href={'/guides/' + g.slug}>{g.title} · sources and limits</Link>
        </article>
      ))}
      {nav}
    </>
  );
}
