import Link from 'next/link';
import regions from '../../content/country-coverage.json';
import intents from '../../content/research-intents.json';
import { countryGuides, guideCountryNames } from '../../lib/guides';
export const metadata = {
  title: 'Fragrance buyer research questions by country',
  description:
    'Explore questions about fragrance supplier verification, product testing, documents, equipment and purchasing.',
  robots: { index: false, follow: true },
  alternates: { canonical: '/research-questions' },
};
const countries = Object.values(regions)
  .flat()
  .sort((a, b) =>
    (guideCountryNames.of(a) ?? a).localeCompare(guideCountryNames.of(b) ?? b),
  );
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; intent?: string }>;
}) {
  const p = await searchParams;
  const country =
    typeof p.country === 'string' && countries.includes(p.country.toUpperCase())
      ? p.country.toUpperCase()
      : '';
  const intent =
    typeof p.intent === 'string' && intents.some((i) => i.id === p.intent)
      ? p.intent
      : '';
  const rows = intents.filter((i) => !intent || i.id === intent);
  const name = country
    ? (guideCountryNames.of(country) ?? country)
    : 'your market';
  return (
    <>
      <h1>Fragrance buyer research questions</h1>
      <p>
        Choose a country and the subject you need to investigate. These are
        proposed buyer questions, not measured search-volume data or completed
        investigations.
      </p>
      <form className="inline">
        <select name="country" aria-label="Country" defaultValue={country}>
          <option value="">Any country</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {guideCountryNames.of(c)}
            </option>
          ))}
        </select>
        <select
          name="intent"
          aria-label="Research subject"
          defaultValue={intent}
        >
          <option value="">All subjects</option>
          {intents.map((i) => (
            <option key={i.id} value={i.id}>
              {i.title}
            </option>
          ))}
        </select>
        <button>Explore</button>
        <Link href="/research-questions">Reset</Link>
      </form>
      {country && (
        <div className="notice">
          <strong>{name}</strong> ·{' '}
          {countryGuides[country] ? (
            <Link href={'/guides/' + countryGuides[country]}>
              Country checklist and review status
            </Link>
          ) : (
            <>
              A country-specific checklist has not yet been prepared. General
              educational guidance is available below.
            </>
          )}
          <form action="/companies" className="inline">
            <input type="hidden" name="country" value={country} />
            <button formAction="/buyer-checklist">
              Build a buyer checklist
            </button>
            <button>Companies</button>
            <button formAction="/products">Products</button>
            <button formAction="/research">Published research</button>
          </form>
        </div>
      )}
      <div className="grid">
        {rows.map((i) => (
          <article key={i.id}>
            <h2>{i.title}</h2>
            <p>{i.question.replace('{country}', name)}</p>
            <Link href={'/guides/' + i.guide}>
              Read general educational guidance
            </Link>
          </article>
        ))}
      </div>
      <p>
        <Link
          href={
            country
              ? '/product-research?country=' + country
              : '/product-research'
          }
        >
          Explore product-specific evaluation methods
        </Link>
      </p>
      <p>
        These resources do not establish supplier quality, regulatory approval
        or local research coverage.{' '}
        <Link href="/methodology">Read our methodology</Link>.
      </p>
    </>
  );
}
