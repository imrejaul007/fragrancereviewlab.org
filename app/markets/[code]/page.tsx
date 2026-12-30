import {cache} from 'react';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {market,marketRecords} from '../../../lib/markets';
import {approvedGuide} from '../../../lib/guide-publication';
import {hasMarketEvidence,marketPage,marketPageSize} from '../../../lib/market-policy.mjs';
import {pageMeta} from '../../../lib/metadata';
import MarketReferences from '../../buyer-checklist/market-references';
export const dynamic='force-dynamic';
type Props={params:Promise<{code:string}>,searchParams:Promise<Record<string,string|string[]|undefined>>};
const get=cache(async (segment:string,raw?:string|string[])=>{
 const page=marketPage(raw);
 if(!page)notFound();
 const data=market(segment);if(!data)notFound();
 const [local,approved]=await Promise.all([marketRecords(data.code,page),data.guide?approvedGuide(data.guide):Promise.resolve(undefined)]);
 if(page>1&&!local.items.length)notFound();
 const pages=Math.ceil(local.count/marketPageSize);
 const href=(n:number)=>data.path+(n===1?'':'?page='+n);
 return {...data,local,approved,page,pages,href};
});
export async function generateMetadata({params,searchParams}:Props){
 const filters=await searchParams,x=await get((await params).code,filters.page);
 return {...pageMeta(x.path,'Fragrance supplier research in '+x.place,'Explore dated identity and trade reference links, available buyer guidance, and published research tagged to '+x.place+'.'),
  robots:{index:!Object.keys(filters).length&&hasMarketEvidence(!!x.approved,x.local.count),follow:true}};
}
export default async function Page({params,searchParams}:Props){
 const x=await get((await params).code,(await searchParams).page);
 return <>
 <Link href="/coverage">Global research coverage</Link> <span>· {x.region}</span>
 <h1>Fragrance supplier research in {x.place}</h1>
 <p>Find starting points for checking fragrance houses, oil suppliers, retailers, distributors and product evidence tagged to this market. A market is not the same as manufacture origin, delivery coverage or legal jurisdiction. FRL has not examined every seller.</p>
 <section><h2>Evidence and coverage</h2>
 <p>{x.local.count} current published FRL research or directory records tagged to {x.place}. {x.local.count===0?'No country-tagged investigation is published yet. This does not imply an absence of businesses or a quality finding.':'These entries have their own scope, dates and limitations; they are not a complete market ranking.'}</p>
 {x.approved?<p>Current independently approved country buyer guide: <Link href={'/guides/'+x.approved.slug}>{x.approved.title}</Link>.</p>:x.guide?<p>Country buyer guide: <Link href={'/guides/'+x.guide}>draft guidance, awaiting independent approval</Link>.</p>:<p>Dedicated country guidance is not independently researched yet. Use general buyer methods, then verify the relevant local requirements.</p>}
 {x.local.items.length>0&&<ul>{x.local.items.map(r=><li key={r.kind+':'+r.slug}><a href={r.url}>{r.title}</a><p>{r.summary}</p></li>)}</ul>}
 {x.pages>1&&<nav aria-label="Market records">
   {x.page>1&&<Link href={x.href(x.page-1)}>Previous</Link>}
   <span>Page {x.page} of {x.pages}</span>
   {x.page<x.pages&&<Link href={x.href(x.page+1)}>Next</Link>}
 </nav>}
 <form action="/research-questions"><input type="hidden" name="country" value={x.code}/><div className="inline">
 <button>Explore buyer questions</button><button formAction="/buyer-checklist">Printable checklist</button><button formAction="/companies">Company records</button><button formAction="/products">Product records</button><button formAction="/research">Published research</button>
 </div></form></section>
 <MarketReferences code={x.code} place={x.place}/>
 <section><h2>How to assess a fragrance supplier</h2>
 <ul><li>Match the legal seller, invoice and actual company or branch before interpreting a rating.</li>
 <li>Ask for batch-specific technical documents and compare each document with the product and intended application.</li>
 <li>Purchase an ordinary-channel sample where appropriate and define the test method and limitations before drawing conclusions.</li></ul>
 <p><Link href="/methodology">Review methodology</Link> · <Link href="/product-research">Product evaluation methods</Link> · <Link href="/sources">Official reference sources</Link></p>
 </section></>;
}
