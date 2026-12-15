import Link from 'next/link';
import types from '../../content/product-research-types.json';
import regions from '../../content/country-coverage.json';
import { categories } from '../../lib/catalog';
import { guideCountryNames } from '../../lib/guides';
export const metadata = {
  title: 'Product research by fragrance industry type',
  description:
    'Find educational evaluation methods for fragrance oils, perfumes, oud, ingredients, packaging, equipment and professional services.',
  alternates: { canonical: '/product-research' },
  robots: { index: false, follow: true },
};
const countries = Object.values(regions)
  .flat()
  .sort((a, b) =>
    (guideCountryNames.of(a) ?? a).localeCompare(guideCountryNames.of(b) ?? b),
  );
import { normalize } from '../../lib/terms.mjs';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; country?: string }>;
}) {
  const p = await searchParams;
  const q = typeof p.q === 'string' ? p.q.slice(0, 100) : '';
  const category =
    typeof p.category === 'string' && categories.includes(p.category)
      ? p.category
      : '';
  const country =
    typeof p.country === 'string' && countries.includes(p.country.toUpperCase())
      ? p.country.toUpperCase()
      : '';
  const terms = normalize(q).split(/\s+/).filter(Boolean);
  const rows = types.filter(
    (t) =>
      (!category || t.category === category) &&
      terms.every((term) =>
        normalize(
          [t.title, t.category, t.question, ...t.aliases].join(' '),
        ).includes(term),
      ),
  );
  return (
    <>
      <h1>Research fragrance products and services</h1>
      <p>
        Explore {types.length} product and service types. These are educational
        evaluation pathways, not verified product listings, ratings or completed
        tests. Local-language search terms are draft discovery aids.
      </p>
      <form className="inline">
        <input
          name="q"
          aria-label="Search product types"
          defaultValue={q}
          placeholder="Oud, GC-MS, Duftöl, 香精…"
        />
        <select
          name="category"
          aria-label="Product category"
          defaultValue={category}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select name="country" aria-label="Country" defaultValue={country}>
          <option value="">Any country</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {guideCountryNames.of(c)}
            </option>
          ))}
        </select>
        <button>Search</button>
        <Link href="/product-research">Reset</Link>
      </form>
      <p>
        {rows.length} research pathways
        {country ? ' · ' + guideCountryNames.of(country) : ''}
      </p>
      {!rows.length && (
        <p data-empty="">
          No matching type. Try a broader term or{' '}
          <Link href="/research-questions">browse research questions</Link>.
        </p>
      )}
      <div className="grid">
        {rows.map((t) => (
          <article key={t.id}>
            <p className="eyebrow">{t.category}</p>
            <h2>{t.title}</h2>
            <p>{t.question}</p>
            <p>
              <Link href={'/guides/' + t.guide}>
                Educational evaluation guide
              </Link>
            </p>
            <form action="/products">
              <input type="hidden" name="category" value={t.category} />
              {country && (
                <input type="hidden" name="country" value={country} />
              )}
              <button>Browse {t.category} records</button>
            </form>
          </article>
        ))}
      </div>
      {country && (
        <p>
          <Link href={'/research-questions?country=' + country}>
            Buyer questions and local research guidance
          </Link>
        </p>
      )}
      <p>
        <Link href="/methodology">Research methodology</Link> ·{' '}
        <Link href="/coverage">Global coverage</Link>
      </p>
    </>
  );
}
