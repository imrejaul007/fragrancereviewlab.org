import Link from 'next/link';
import regions from '../../content/country-coverage.json';
import { countryGuides, guideCountryNames } from '../../lib/guides';
export const metadata = {
  title: 'Global research coverage',
  description:
    'Select a market to explore buyer questions, research filters and supplier checklists.',
  alternates: { canonical: '/coverage' },
};
export default function Page() {
  const codes = Object.values(regions).flat();
  return (
    <>
      <h1>Global research coverage</h1>
      <p>
        Choose from {codes.length} country filters. These are navigation
        options. Only a published investigation establishes evidence about a
        company or product.
      </p>
      <form action="/research-questions">
        <label>
          Country
          <select name="country" required defaultValue="">
            <option value="">Select a country</option>
            {Object.entries(regions).map(([region, items]) => (
              <optgroup key={region} label={region}>
                {items.map((c) => (
                  <option key={c} value={c}>
                    {guideCountryNames.of(c)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <button>Find questions and records</button>
        <div className="inline">
          {[
            ['buyer-checklist', 'Printable checklist'],
            ['companies', 'Companies'],
            ['products', 'Products'],
            ['research', 'Published research'],
            ['product-research', 'Product methods'],
          ].map(([path, label]) => (
            <button key={path} formAction={'/' + path}>
              {label}
            </button>
          ))}
        </div>
      </form>
      <h2>Country research profiles</h2>
      <p>
        {codes.length} dedicated market profiles, including {Object.keys(countryGuides).length} country buyer guide mappings. Profiles distinguish available records and reviewed guidance from research gaps.
      </p>
      {Object.entries(regions).map(([region, items]) => (
        <section key={region}>
          <h3>{region}</h3>
          <div className="inline">
            {items
              .map((c) => (
                <Link key={c} href={'/markets/' + c.toLowerCase()}>
                  {guideCountryNames.of(c)}
                </Link>
              ))}
          </div>
        </section>
      ))}
      <p>
        <Link href="/guides/global-fragrance-research">
          How to research suppliers by country
        </Link>{' '}
        · <Link href="/sources">Authority directory</Link> ·{' '}
        <Link href="/industry-associations">Industry associations</Link>
      </p>
      <p>
        Geographic reference:{' '}
        <a href="https://unstats.un.org/unsd/methodology/m49/overview/">
          UN M49
        </a>
        . This directory lists 193 UN members and two observer states.
      </p>
    </>
  );
}
