import taxonomy from '../../content/industry-product-taxonomy.json';
import Link from 'next/link';
import { matches } from '../../lib/terms.mjs';
import topics from '../../content/buyer-topics.json';
import methods from '../../content/product-research-types.json';
type Props = { searchParams: Promise<{ q?: string }> };
const meta = {
  title: 'Fragrance industry product types',
  description:
    'Explore fragrance materials, finished products, packaging and equipment research scope.',
  alternates: { canonical: '/product-types' },
};
const mapping: Record<string, string[]> = {
  'Attars and musk': ['Attars'],
  'Botanical materials': ['Essential oils', 'Botanical extracts'],
  'Aroma chemicals and bases': ['Aroma chemicals', 'Perfumery bases'],
  'Carriers and formulation': ['Perfumery bases'],
  Incense: ['Bakhoor and incense'],
  'Home and air care': ['Home fragrances'],
  'Candle and soap supplies': ['Candle supplies', 'Cosmetic fragrances'],
  'Personal care and industrial': [
    'Cosmetic fragrances',
    'Industrial fragrances',
  ],
  'Kits and services': ['Professional services', 'Education'],
};
export async function generateMetadata({ searchParams }: Props) {
  return Object.keys(await searchParams).length
    ? { ...meta, robots: { index: false, follow: true } }
    : meta;
}
export default async function Page({ searchParams }: Props) {
  const p = await searchParams;
  const q = typeof p.q === 'string' ? p.q.slice(0, 100) : '';
  const groups = taxonomy.groups
    .map((g) => ({
      ...g,
      types: g.types.filter((t) => {
        const topic = topics.topics[t.name as keyof typeof topics.topics];
        const m = methods.find((x) => x.id === topic);
        return matches(
          [t.name, g.category, m?.title, ...(m?.aliases ?? [])].join(' '),
          q,
        );
      }),
    }))
    .filter((g) => g.types.length);
  return (
    <>
      <h1>Fragrance industry product types</h1>
      <p>
        Research scope:{' '}
        {taxonomy.groups.reduce((n, g) => n + g.types.length, 0)} product and
        service types. These are classifications, not tested products,
        endorsements or ratings.
      </p>
      <p>
        <Link href="/products">Published product reviews</Link> ·{' '}
        <Link href="/methodology">Review methodology</Link>
      </p>
      <form className="inline">
        <input
          name="q"
          aria-label="Find an industry type"
          placeholder="Search materials, equipment or services"
          defaultValue={q}
        />
        <button>Search types</button>
        <Link href="/product-types">Reset</Link>
      </form>
      {!groups.length && (
        <p data-empty="">No matching types. Try a broader search.</p>
      )}
      {groups.map((g) => (
        <section key={g.category}>
          <h2>{g.category}</h2>
          <div className="inline">
            {(mapping[g.category] ?? [g.category]).map((c) => (
              <Link
                key={c}
                href={{ pathname: '/product-research', query: { category: c } }}
              >
                {c} research methods
              </Link>
            ))}
          </div>
          <ul>
            {g.types.map((t) => (
              <li key={t.name}>
                <form action="/buyer-checklist">
                  <button className="topic" name="type" value={t.name}>
                    {t.name}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
