import regions from '../../content/country-coverage.json';
const markets = Object.values(regions).flat();
import { paginate } from '../../lib/paginate';
import Link from 'next/link';
import {
  guides,
  guideCategories,
  searchGuides,
  countryGuides,
  guideCountryNames,
} from '../../lib/guides';
import { approvedGuides } from '../../lib/guide-publication';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Fragrance research and buyer guides',
  description:
    'Educational guides to testing fragrance products, technical documents and evidence.',
  alternates: { canonical: '/guides' },
  robots: { index: false, follow: true },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    country?: string;
    page?: string;
  }>;
}) {
  const p = await searchParams;
  const q = typeof p.q === 'string' ? p.q.slice(0, 100) : '';
  const c = typeof p.category === 'string' ? p.category.slice(0, 100) : '';
  const country =
    typeof p.country === 'string' &&
    /^[a-z]{2}$/i.test(p.country)
      ? p.country.toUpperCase()
      : '';
  const rows = searchGuides(q, c, country);
  const { items, nav } = paginate(rows, p.page, '/guides', {
    q,
    category: c,
    country,
  });
  const approved = new Set((await approvedGuides()).map((g) => g.slug));
  return (
    <>
      <div className="eyebrow">Guide library</div><h1>Fragrance research and buyer guides</h1>
      <p>
        <Link href="/reviewed-guides">View independently reviewed guides</Link>{' '}
        · <Link href="/product-research">Browse by product type</Link>
      </p>
      <p>
        Explore {guides.length} educational guides; {approved.size} approved.
        These explain how to evaluate evidence; they are not product test
        results, endorsements or legal advice.
      </p>
      <form className="inline filters" role="search">
        <input placeholder="Search by topic or product" maxLength={100} name="q" aria-label="Search guides" defaultValue={q} />
        <select name="category" aria-label="Topic" defaultValue={c}>
          <option value="">All topics</option>
          {guideCategories.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select name="country" aria-label="Country" defaultValue={country}>
          <option value="">All countries</option>
          {[...markets]
            .sort((a, b) =>
              (guideCountryNames.of(a) ?? a).localeCompare(
                guideCountryNames.of(b) ?? b,
              ),
            )
            .map((code) => (
              <option key={code} value={code}>
                {guideCountryNames.of(code)}
              </option>
            ))}
        </select>
        <button>Search</button>
        <Link href="/guides">Reset</Link>
      </form>
      <p role="status">{rows.length} {rows.length === 1 ? 'guide' : 'guides'} found</p>
      {country && !Object.hasOwn(countryGuides, country) && (
        <p className="notice">
          No dedicated guide is available for {guideCountryNames.of(country) ?? country}.{' '}
          {markets.includes(country) && (
            <Link href={'/buyer-checklist?country=' + country}>Prepare a purchase checklist for this market</Link>
          )}
        </p>
      )}
      {rows.length === 0 && (
        <p data-empty="">
          No matching guide. Try fewer words or browse the{' '}
          <Link href="/coverage">global research directory</Link>.
        </p>
      )}
      <div className="grid">
        {items.map((g) => (
          <article key={g.slug}>
            <p className="status" data-approved={approved.has(g.slug)}>
              {g.category} · {approved.has(g.slug) ? 'Approved' : 'Draft'}
            </p>
            <h2>
              <Link href={'/guides/' + g.slug}>{g.title}</Link>
            </h2>
            <p>{g.summary}</p>
          </article>
        ))}
      </div>
      {nav}
    </>
  );
}

