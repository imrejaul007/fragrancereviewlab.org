import Link from 'next/link';
import { countryGuides } from '../lib/guides';
import { sections, categories } from '../lib/catalog';
import { pageMeta, publisher, jsonLd } from '../lib/metadata';
export const metadata = pageMeta(
  '/',
  'Fragrance reviews and supplier research',
  'Explore fragrance testing methods, verify product documentation and find supplier research with evidence and conflict disclosures.',
);
export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({ '@context': 'https://schema.org', ...publisher }),
        }}
      />
      <section className="hero">
        <div className="eyebrow">A global research initiative in formation</div>
        <h1>How to check a fragrance supplier</h1>
        <p>
          Before you order, check the seller’s identity, compare batch documents
          and decide what a sample can tell you. Fragrance Review Lab explains
          each step and the evidence behind it.
        </p>
        <div className="inline">
          <Link className="button primary" href="/buyer-checklist">
            Build a buyer checklist
          </Link>
          <Link href="/methodology">See how we review evidence</Link>
          <Link href="/about">About the project</Link>
        </div>
      </section>
      <div className="notice">
        <strong>Research status:</strong> No product or company is rated until
        supporting evidence is reviewed. This platform does not claim accredited
        laboratory or registered nonprofit status.
      </div>
      <h2>How to verify a fragrance supplier before buying</h2>
      <p>
        Investigate perfume oil manufacturers, wholesalers, retailers and
        product claims in your market. Compare batch documentation, sample
        performance and seller identity before making a purchase.
      </p>
      <div className="grid">
        <Link
          className="panel"
          href="/guides?category=Country%20buyer%20research"
        >
          <h3>Country buyer checklists</h3>
          <p>
            Country-specific educational guidance for{' '}
            {Object.keys(countryGuides).length} markets, with source references
            and editorial status.
          </p>
        </Link>
        <Link className="panel" href="/guides/verify-fragrance-supplier">
          <h3>Supplier due diligence</h3>
          <p>Check identity, documents, payment details and samples.</p>
        </Link>
        <Link className="panel" href="/coverage">
          <h3>Research by country</h3>
          <p>Browse geographic filters for published evidence.</p>
        </Link>
      </div>
      <h2>Research and buyer guides</h2>
      <p>
        <Link className="button" href="/research-questions">
          Explore buyer questions by country and subject
        </Link>
      </p>
      <form className="inline" action="/guides">
        <input
          name="q"
          aria-label="Search research guides"
          placeholder="Search supplier checks, IFRA, testing…"
        />
        <button>Search guides</button>
      </form>
      <p>
        Learn how to investigate technical documents, evaluate products and
        interpret evidence before buying.
      </p>
      <Link className="button" href="/guides">
        Explore educational guides
      </Link>
      <p>
        <Link href="/coverage">Global coverage directory</Link> ·{' '}
        <Link href="/research-protocols">Research reporting templates</Link>
      </p>
      <p>
        <Link href="/glossary">Research glossary</Link> ·{' '}
        <Link href="/faq">Frequently asked questions</Link>
      </p>
      <p>
        <Link href="/sources">Official regulatory sources</Link> ·{' '}
        <Link href="/languages">Language access</Link>
      </p>
      <h2>Industry coverage</h2>
      <Link href="/product-types">Product and equipment directory</Link> ·{' '}
      <Link href="/industry-associations">Industry association sources</Link>
      <p>
        <Link className="button" href="/product-research">
          Explore product and equipment evaluation methods
        </Link>
      </p>
      <div className="inline">
        {categories.map((c) => (
          <Link
            className="tag"
            key={c}
            href={{ pathname: '/product-research', query: { category: c } }}
          >
            {c}
          </Link>
        ))}
      </div>
      <h2>Explore the research platform</h2>
      <form className="inline" action="/companies">
        <input
          aria-label="Search companies"
          name="q"
          placeholder="Search fragrance companies"
        />
        <button>Explore directory</button>
      </form>
      <div className="grid">
        {Object.entries(sections).map(([key, s]) => (
          <Link className="panel" key={key} href={'/' + key}>
            <h2>{s.title}</h2>
            <p>{s.description}</p>
          </Link>
        ))}
      </div>
      <h2>Our proposed review process</h2>
      <div className="grid">
        {[
          'Purchase and identify samples',
          'Blind sensory and application testing',
          'Review technical evidence',
          'Independent editorial assessment',
        ].map((x, i) => (
          <div className="panel" key={x}>
            <div className="eyebrow">Step {i + 1}</div>
            <h2>{x}</h2>
          </div>
        ))}
      </div>
      <Link className="button" href="/methodology">
        Read the methodology
      </Link>
    </>
  );
}
