import taxonomy from '../../content/industry-product-taxonomy.json';
import Link from 'next/link';
export const metadata = {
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
export default function Page() {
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
      {taxonomy.groups.map((g) => (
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
              <li key={t.name}>{t.name}</li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
