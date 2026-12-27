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
      </section><><style>{`
 .ed-48 { box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);align-items:center;gap:22px 4%;position:relative;isolation:isolate;width:100%;margin:0 auto 28px;background:#edf1ff;color:#1c2a63;padding:clamp(24px,4.4vw,84px) clamp(20px,6vw,112px);text-align:start;font:normal 17px/1.55 Arial,sans-serif;overflow-wrap:anywhere}
 .ed-48 *{box-sizing:border-box;min-width:0}
 .ed-48 .ed-cap{font:700 13px/1.45 "Courier New",monospace;color:#384788;letter-spacing:.11em;text-transform:uppercase}
 .ed-48 .ed-title{font:470 clamp(38px,5.2vw,90px)/1.03 Georgia,serif;color:#1c2a63;letter-spacing:-.042em;text-wrap:balance;margin:17px 0;max-width:21ch;text-transform:none}
 .ed-48 .ed-text{font:normal clamp(16px,1.35vw,22px)/1.5 Arial,sans-serif;color:#1c2a63;max-width:50ch;margin:0}
 .ed-48 .ed-plate{width:100%;max-width:470px;height:auto;display:block;color:#384788;justify-self:center;align-self:center}
 .ed-48 .ed-links{display:grid;grid-column:1/-1;grid-template-columns:repeat(auto-fit,minmax(min(100%,192px),1fr));gap:12px;align-items:stretch}
 .ed-48 .ed-links :is(a,label){display:flex;align-items:center;gap:13px;padding:15px 6px;color:#1c2a63;background:transparent;border:0;border-top:1px solid #384788;text-decoration:none;min-height:52px;margin:0;cursor:pointer;text-align:start}
 .ed-48 .ed-links span{color:#384788;font:700 14px/1.4 "Courier New",monospace}
 .ed-48 small{font:14px/1.5 Arial,sans-serif;grid-column:1/-1;color:#1c2a63}
 .ed-48 input[type=checkbox]{width:21px;height:21px;accent-color:#1c2a63;cursor:pointer}
 .ed-48 .ed-links strong{font:600 17px/1.36 Arial,sans-serif;letter-spacing:normal;color:#1c2a63}
 .ed-48 .ed-links a:after{content:"";width:8px;height:8px;margin-inline-start:auto;margin-inline-end:6px;border:solid #384788;border-width:2px 2px 0 0;transform:rotate(45deg);flex:none}
 .ed-48 .ed-links :is(a,label):hover strong{text-decoration:underline;text-underline-offset:4px}
 .ed-48 .ed-links :is(a:focus-visible,label:focus-within){outline:3px solid #384788;outline-offset:3px}
 .ed-48 .ed-links label:has(:checked) strong{text-decoration:line-through}
 .ed-48{background-image:linear-gradient(90deg,transparent 97%,#80808012 97%),linear-gradient(transparent 97%,#80808012 97%);background-size:29px 29px}.ed-48 .ed-title{font-family:Arial,sans-serif;font-weight:700;letter-spacing:-.065em}.ed-48 .ed-links :is(a,label){border:1px solid #384788;padding:16px}@media(max-width:800px){.ed-48{display:flex;flex-direction:column;align-items:stretch;gap:16px;padding:24px 20px}.ed-48 .ed-plate{order:0;max-height:135px;height:auto}.ed-48 .ed-links{display:grid;grid-template-columns:1fr;gap:3px;margin:0}.ed-48 .ed-links :is(a,label){flex-direction:row;align-items:center;padding:10px;min-height:50px;border-width:1px}.ed-48 .ed-links span{font-size:14px}.ed-48 .ed-links strong{font-size:17px}.ed-48 .ed-title{letter-spacing:-.04em;margin:12px 0;font-size:clamp(32px,9vw,54px)}}`}</style><section className="ed-48"><div><div className="ed-cap">Fragrance Review Lab</div><h2 className="ed-title">Inspect the evidence</h2><p className="ed-text">Set up a review that separates the product, the conditions and the conclusion.</p></div><svg className="ed-plate" viewBox="0 0 360 260" aria-hidden="true" stroke="currentColor" strokeWidth="1.55" fill="none"><path d="M18 208H353M18 24V208"/><path d="M30 208v11"/><path d="M36 208v5"/><path d="M42 208v5"/><path d="M48 208v5"/><path d="M54 208v5"/><path d="M60 208v11"/><path d="M66 208v5"/><path d="M72 208v5"/><path d="M78 208v5"/><path d="M84 208v5"/><path d="M90 208v11"/><path d="M96 208v5"/><path d="M102 208v5"/><path d="M108 208v5"/><path d="M114 208v5"/><path d="M120 208v11"/><path d="M126 208v5"/><path d="M132 208v5"/><path d="M138 208v5"/><path d="M144 208v5"/><path d="M150 208v11"/><path d="M156 208v5"/><path d="M162 208v5"/><path d="M168 208v5"/><path d="M174 208v5"/><path d="M180 208v11"/><path d="M186 208v5"/><path d="M192 208v5"/><path d="M198 208v5"/><path d="M204 208v5"/><path d="M210 208v11"/><path d="M216 208v5"/><path d="M222 208v5"/><path d="M228 208v5"/><path d="M234 208v5"/><path d="M240 208v11"/><path d="M246 208v5"/><path d="M252 208v5"/><path d="M258 208v5"/><path d="M264 208v5"/><path d="M270 208v11"/><path d="M276 208v5"/><path d="M282 208v5"/><path d="M288 208v5"/><path d="M294 208v5"/><path d="M300 208v11"/><path d="M306 208v5"/><path d="M312 208v5"/><path d="M318 208v5"/><path d="M324 208v5"/><path d="M330 208v11"/><path d="M336 208v5"/><path d="M342 208v5"/><path d="M348 208v5"/><path d="M82 39v99a28 28 0 1 1 -39 0V39M35 39h55" transform="translate(0 0)"/><circle cx="62" cy="162" r="10" fill="currentColor"/><path d="M152 39v99a28 28 0 1 1 -39 0V39M35 39h55" transform="translate(0 0)"/><circle cx="132" cy="162" r="10" fill="currentColor"/><path d="M222 39v99a28 28 0 1 1 -39 0V39M35 39h55" transform="translate(0 0)"/><circle cx="202" cy="162" r="10" fill="currentColor"/><path d="M292 39v99a28 28 0 1 1 -39 0V39M35 39h55" transform="translate(0 0)"/><circle cx="272" cy="162" r="10" fill="currentColor"/><path d="M362 39v99a28 28 0 1 1 -39 0V39M35 39h55" transform="translate(0 0)"/><circle cx="342" cy="162" r="10" fill="currentColor"/></svg><div className="ed-links"><label><input type="checkbox"/><span>01</span><strong>Product identity</strong></label><label><input type="checkbox"/><span>02</span><strong>Test conditions</strong></label><label><input type="checkbox"/><span>03</span><strong>Disclosure</strong></label></div><small>Planning checklist · Selections clear on reload</small></section></>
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
