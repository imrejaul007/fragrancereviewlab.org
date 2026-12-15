import Link from 'next/link';
import taxonomy from '../../content/industry-product-taxonomy.json';
import topics from '../../content/buyer-topics.json';
import regions from '../../content/country-coverage.json';
import methods from '../../content/product-research-types.json';
import { findGuide, countryGuides, guideCountryNames } from '../../lib/guides';
import { pageMeta } from '../../lib/metadata';
import Worksheet from './worksheet';
import MarketReferences from './market-references';
type Props = { searchParams: Promise<{ country?: string; type?: string }> };
const codes = Object.values(regions).flat();
const groups = taxonomy.groups;
const meta = pageMeta(
  '/buyer-checklist',
  'Fragrance buyer checklist',
  'Select a product and destination to prepare a printable supplier checklist, find related methods and follow available market references.',
);
export async function generateMetadata({ searchParams }: Props) {
  return Object.keys(await searchParams).length
    ? { ...meta, robots: { index: false, follow: true } }
    : meta;
}
export default async function Page({ searchParams }: Props) {
  const p = await searchParams;
  const code =
    typeof p.country === 'string' && codes.includes(p.country.toUpperCase())
      ? p.country.toUpperCase()
      : '';
  const place = code ? guideCountryNames.of(code) : '';
  const group = groups.find((g) => g.types.some((t) => t.name === p.type));
  const name = group && p.type ? p.type : '';
  const ref = topics.topics[name as keyof typeof topics.topics] ?? '';
  const method = methods.find((t) => t.id === ref);
  const guide = findGuide(method?.guide ?? ref.replace(/^guide:/, ''));
  const local =
    code && countryGuides[code] ? findGuide(countryGuides[code]) : undefined;
  const questions = [
    'Who is the contracting party? Match the quotation, invoice and payment recipient. Record whether the seller manufactures, distributes or resells.',
    'Which exact item, model, lot or service scope does the offer cover? Ask for a dated specification and a written list of substitutions.',
    ...(group
      ? [topics.checks[group.category as keyof typeof topics.checks]]
      : []),
    ...(method ? [method.question] : []),
    'Which dated source supports each claim? Record the issuer, reference number, what was checked and what remains uncertain.',
    'Can you compare a sample, demonstration or work example with the final delivery? Agree in writing how differences will be resolved.',
    'What is included in the price? Compare quantity, currency, shipping, lead time, extra charges and return terms.',
    ...(place
      ? [
          'For ' +
            place +
            ', who confirms local suitability and delivery requirements? Ask for the responsible party and a current primary source.',
        ]
      : []),
  ];
  return (
    <>
      <div className="eyebrow">Purchase planning</div>
      <h1>Fragrance buyer checklist</h1>
      <p>
        Choose from {Object.keys(topics.topics).length} product and service
        types and {codes.length} markets. These questions help organize
        evidence. Completing the list does not verify a supplier.
      </p>
      <form className="choices" key={name + code}>
        <label>
          Product or service
          <select name="type" defaultValue={name}>
            <option value="">General purchase</option>
            {groups.map((g) => (
              <optgroup label={g.category} key={g.category}>
                {g.types.map((t) => (
                  <option key={t.name}>{t.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Destination
          <select name="country" defaultValue={code}>
            <option value="">Any destination</option>
            {Object.entries(regions).map(([region, items]) => (
              <optgroup label={region} key={region}>
                {items.map((c) => (
                  <option key={c} value={c}>
                    {guideCountryNames.of(c)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="inline">
          <button>Prepare checklist</button>
          <Link href="/buyer-checklist">Reset</Link>
        </div>
      </form>
      {((p.country && !code) || (p.type && !name)) && (
        <p role="alert">
          An unknown selection was ignored. Choose a listed option.
        </p>
      )}
      <h2>
        {name || 'General purchase'}
        {place ? ' · ' + place : ''}
      </h2>
      <Worksheet key={name + code} questions={questions} />
      <h2>Related guidance</h2>
      <p>
        Check each guide’s editorial status. A related method can cover a
        different format or application. Confirm its relevance before using it.
      </p>
      <ul>
        <li>
          <Link href="/guides/verify-fragrance-supplier">
            Supplier identity checklist
          </Link>
        </li>
        {guide && guide.slug !== 'verify-fragrance-supplier' && (
          <li>
            <Link href={'/guides/' + guide.slug}>{guide.title}</Link>
          </li>
        )}
        {local && (
          <li>
            <Link href={'/guides/' + local.slug}>{local.title}</Link>
          </li>
        )}
      </ul>
      {code && !local && (
        <p className="notice">
          General guidance only. There is no dedicated country checklist for{' '}
          {place} yet.
        </p>
      )}
      {local && (
        <>
          <h3>References listed for {place}</h3>
          <ul>
            {local.sources.map((s, i) => (
              <li key={i}>
                <a href={s.url} rel="noreferrer">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      {code && place && <MarketReferences code={code} place={place} />}
      <div className="inline">
        <Link href="/sources">Authority directory</Link>
        <Link href="/product-types">Explore the catalogue</Link>
      </div>
    </>
  );
}
