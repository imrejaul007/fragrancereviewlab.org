import Link from 'next/link';
import { approvedGuides, filterApproved } from '../../lib/guide-publication';
import { countryForGuide, guideCountryNames } from '../../lib/guides';
import { paginate } from '../../lib/paginate';

export const dynamic = 'force-dynamic';
type Props = {
  searchParams: Promise<{ q?: string; category?: string; country?: string; page?: string }>;
};
export async function generateMetadata({ searchParams }: Props) {
  const filtered = Object.keys(await searchParams).length > 0;
  return {
    title: 'Independently reviewed fragrance education',
    description: 'Find fragrance buying guides by product, method and destination, with review dates and credits.',
    alternates: { canonical: '/reviewed-guides' },
    robots: { index: !filtered && (await approvedGuides()).length > 0, follow: true },
  };
}
export default async function Page({ searchParams }: Props) {
  const p = await searchParams;
  const field = (v?: string) => typeof v === 'string' ? v.trim().slice(0, 100) : '';
  const q = field(p.q), category = field(p.category), country = field(p.country).toUpperCase();
  const approved = await approvedGuides();
  const categories = [...new Set(approved.map(g => g.category))].sort();
  const markets = approved.flatMap(g => {
    const code = countryForGuide(g.slug);
    return code ? [{ code, name: guideCountryNames.of(code) ?? code }] : [];
  }).sort((a, b) => a.name.localeCompare(b.name));
  const rows = filterApproved(approved, q, category, country);
  const { items, nav } = paginate(rows, p.page, '/reviewed-guides', { q, category, country });
  return (
    <>
      <h1>Reviewed fragrance research guides</h1>
      <p>Every guide here has an independent editorial review for its current version. The review covers educational content only. It gives no product endorsement or regulatory approval.</p>
      {!approved.length ? (
        <p className="notice">No current guide approvals are available.</p>
      ) : (
        <>
          <form className="inline">
            <label>Question or keyword<input name="q" maxLength={100} defaultValue={q} /></label>
            <label>Topic
              <select name="category" defaultValue={category}>
                <option value="">All topics</option>
                {categories.map(c => <option key={c}>{c}</option>)}
              </select>
            </label>
            {!!markets.length && <label>Destination
              <select name="country" defaultValue={country}>
                <option value="">All destinations</option>
                {markets.map(m => <option key={m.code} value={m.code}>{m.name}</option>)}
              </select>
            </label>}
            <button>Search approved guides</button>
            <Link href="/reviewed-guides">Reset</Link>
          </form>
          <p role="status">{rows.length ? `Matching guides: ${rows.length}` : 'No approved guides match these filters.'}</p>
          <div className="grid">
            {items.map(g => (
              <article key={g.slug}>
                <h2><Link href={'/guides/' + g.slug}>{g.title}</Link></h2>
                <p>{g.summary}</p>
                <p className="muted">Reviewed {g.reviewedAt.slice(0, 10)} · {g.reviewerCredit}</p>
              </article>
            ))}
          </div>
          {nav}
        </>
      )}
      <p><Link href="/guides">Explore educational drafts</Link> · <Link href="/review-policy">Review policy</Link> · <Link href="/governance">Governance</Link></p>
    </>
  );
}
