import Link from 'next/link';
import { countryGuides } from '../lib/guides';
import { sections, categories } from '../lib/catalog';
import { pageMeta, publisher, jsonLd } from '../lib/metadata';
import { absolute } from '../lib/site.mjs';

export const metadata = pageMeta('/', 'Fragrance reviews and supplier research',
  'Check fragrance suppliers, compare sample batches and read perfume test reports. Find buyer guides, research methods and a printable checklist.');

const tasks = [
  ['Check a supplier','Match the seller’s identity to the invoice and payment details.','verify-fragrance-supplier','M5 29V12L20 5l15 7v17M11 34V17h18v17M16 22h8m-8 5h8M4 34h32'],
  ['Read a batch report','Find the batch number, test method and results on a certificate of analysis.','certificate-of-analysis','M8 5h16l8 8v21H8zM24 5v9h8M14 20h12m-12 6h7'],
  ['Compare samples','Record differences between the approved sample and a bulk delivery.','sample-vs-bulk','M5 6h12M8 6v11L4 28q-2 6 4 6h7q5 0 3-6l-4-11V6M7 24h9M23 6h12m-9 0v22a4 4 0 0 0 8 0V6M26 20h8'],
];
const answers = [
  ['What should I check before ordering fragrance oil?', 'Match the supplier’s legal name to the invoice, request the batch documents and keep a labelled sample for comparison.', '/buyer-checklist','Build a buyer checklist'],
  ['How can I compare perfume longevity?', 'Apply equal amounts to identical strips at the same time. Use blind labels and record what you can smell at fixed intervals. Strip results alone cannot predict wear on skin.', '/guides/perfume-longevity','Read the longevity guide'],
  ['Does an empty listing mean a supplier failed?', 'No. It means there is no matching published record. A rating requires supporting evidence and review.', '/methodology','See the review method']
];
export default function Home() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html:jsonLd({
      '@context':'https://schema.org','@graph':[publisher,{
        '@type':'WebSite','@id':absolute('/#website'),url:absolute('/'),name:publisher.name,
        publisher:{'@id':publisher['@id']},inLanguage:'en'
      },{'@type':'WebPage',url:absolute('/'),name:metadata.title,isPartOf:{'@id':absolute('/#website')},
        mainEntity:{'@type':'ItemList',itemListElement:tasks.map(([name,,slug],i)=>({
          '@type':'ListItem',position:i+1,name,url:absolute('/guides/'+slug)
        }))}
      }]
    }) }}/>
    <section className="lead">
      <div>
        <div className="eyebrow">Fragrance research &amp; buyer guides</div>
        <h1>Know what’s in <em>your bottle.</em></h1>
        <p>Check a supplier, understand a lab report or compare fragrance samples before you buy.</p>
        <form action="/guides" role="search">
          <input type="search" name="q" maxLength={100} aria-label="Search research guides" placeholder="Search buyer guides…" />
          <button>Search</button>
        </form>
        <div className="topics">Try <Link href="/guides/ifra-certificate">IFRA certificates</Link><Link href="/guides/evaluate-fragrance-oils">Fragrance oils</Link></div>
      </div>
      <figure><img src="/frl-study.webp" alt="Perfume bottle, sample vials and paper testing strips" width="1200" height="800" fetchPriority="high" /></figure>
    </section>
    <section className="start">
      <div className="row"><h2>Before you buy</h2><Link href="/guides">All guides →</Link></div>
      <div className="tasks">{tasks.map(([title,copy,slug,path])=>
        <Link key={slug} href={'/guides/'+slug}>
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d={path}/></svg>
          <h3>{title}</h3><p>{copy}</p>
        </Link>)}</div>
      <details className="quick" open>
        <summary>Quick sample checklist</summary>
        <p>Before comparing samples, record each item below. Marks clear when you reload.</p>
        <div className="ed-links">
          {['Product identity and batch','Test conditions','Supplier and funding disclosure'].map(label=>
            <label key={label}><input type="checkbox" />{label}</label>)}
        </div>
        <Link href="/buyer-checklist">Create a printable buyer checklist →</Link>
      </details>
    </section>
    <section className="answers">
      <div><div className="eyebrow">Buyer questions</div><h2>How to check a fragrance supplier</h2><Link href="/research-questions">Questions by country →</Link></div>
      <div>{answers.map(([q,a,url,label],i)=><details key={url} open={i===0}><summary>{q}</summary><p>{a}</p><Link href={url}>{label} →</Link></details>)}</div>
    </section>
    <section>
      <h2>Research by market and product</h2>
      <p><Link href="/guides?category=Country%20buyer%20research">Country buyer checklists for {Object.keys(countryGuides).length} markets</Link> · <Link href="/coverage">Global coverage directory</Link></p>
      <div className="inline">{categories.map(c=><Link className="tag" key={c} href={{pathname:'/product-research',query:{category:c}}}>{c}</Link>)}</div>
    </section>
    <section>
      <h2>Explore the research platform</h2>
      <p>We only rate products and companies after reviewing evidence. Fragrance Review Lab is an initiative in formation and does not claim laboratory accreditation or registered nonprofit status.</p>
      <form className="inline" action="/companies"><input aria-label="Search companies" name="q" placeholder="Search fragrance companies"/><button>Search companies</button></form>
      <div className="grid">{Object.entries(sections).map(([key,s])=><Link className="panel" key={key} href={'/'+key}><h3>{s.title}</h3><p>{s.description}</p></Link>)}</div>
      <nav aria-label="Research tools"><Link href="/research-protocols">Reporting templates</Link><Link href="/glossary">Glossary</Link><Link href="/sources">Official sources</Link><Link href="/industry-associations">Industry associations</Link><Link href="/compare">Compare records</Link></nav>
    </section>
  </>;
}

