import Link from 'next/link';
import {redirect} from 'next/navigation';
import {user} from '../../../lib/auth';
import {queue,type Filters} from '../queue';
import {kinds} from '../../../lib/catalogue-register.mjs';
import {createAssertion,reviewAssertion} from './actions';
export const dynamic='force-dynamic';
export const metadata={title:'Company and product catalogue research',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<Filters>}){
 const me=await user();if(!me||me.role==='consumer')redirect('/account');
 const filters=await searchParams;
 const company=typeof filters.company==='string'&&/^[1-9]\d{0,17}$/.test(filters.company)?filters.company:null;
 const kind=typeof filters.kind==='string'&&Object.hasOwn(kinds,filters.kind)?filters.kind:null;
 const {items,nav}=await queue('/admin/catalogue',filters,'assertions','catalogue assertions',
 `SELECT a.*,c.title AS company,r.title AS related,p.title AS product,o.observed_on,
    coalesce(d.outcome,'pending') AS decision,d.rationale,(v.id IS NOT NULL) AS is_current
    FROM catalogue_assertions a JOIN records c ON c.id=a.company_id
    LEFT JOIN records r ON r.id=a.related_company_id LEFT JOIN records p ON p.id=a.product_id
    JOIN source_observations o ON o.id=a.source_id
    LEFT JOIN LATERAL (SELECT outcome,rationale FROM catalogue_decisions WHERE assertion_id=a.id ORDER BY id DESC LIMIT 1)d ON true
    LEFT JOIN current_catalogue_assertions v ON v.id=a.id
    WHERE ($1::bigint IS NULL OR a.company_id=$1 OR a.related_company_id=$1)
    AND ($2::text IS NULL OR a.kind=$2)
    AND ($3::boolean OR NOT EXISTS(SELECT 1 FROM reviewer_recusals x WHERE x.reviewer_id=$4 AND x.company_id IN (a.company_id,a.related_company_id)))
    ORDER BY a.id DESC`,[company,kind,me.role==='editor',me.id]);
 return <>
 <Link href="/admin">Editorial workspace</Link> · <Link href="/admin/evidence">Source register</Link> · <Link href="/admin/research">Samples</Link>
 <h1>Company and product catalogue research</h1>
 <p>Map companies, trading relationships, product variants, seller offers and sampled batches using dated source observations. These private assertions do not merge entities, publish prices, imply ownership or assign ratings. A listed price is not a completed purchase. Confirm sources and conflicts independently.</p>
 {filters.message&&<p role="status">{filters.message}</p>}
 {me.role==='editor'&&<section><h2>Add a source-linked assertion</h2>
 <p>Use existing company/product IDs. For an offer, the related company is the seller, and the source observation must belong to that seller. For a batch, use the exact registered sample, with proof. Offer and batch entries require an independently confirmed matching variant.</p>
 {Object.entries(kinds).map(([key,spec])=><details key={key}><summary>{spec.title}</summary>
 <form action={createAssertion}>
 <input type="hidden" name="kind" value={key}/>
 <label>Primary company record ID<input name="company" required pattern="[1-9][0-9]{0,17}" defaultValue={company??''}/></label>
 {['relationship','offer'].includes(key)&&<label>{key==='offer'?'Seller':'Related company'} record ID<input name="related" required pattern="[1-9][0-9]{0,17}"/></label>}
 {key!=='relationship'&&<label>Product record ID<input name="product" required pattern="[1-9][0-9]{0,17}"/></label>}
 {['offer','batch'].includes(key)&&<label>Confirmed variant assertion ID<input name="variant" required pattern="[1-9][0-9]{0,17}"/></label>}
 {key==='batch'&&<label>Registered sample ID<input name="sample" required pattern="[1-9][0-9]{0,17}"/></label>}
 <label>Private source observation ID<input name="source" required pattern="[1-9][0-9]{0,17}"/></label>
 {spec.fields.map(field=><label key={field.key}>{field.label}
 {field.choices.length?<select name={field.key} required><option value="">Choose</option>{field.choices.map(x=><option key={x}>{x}</option>)}</select>:field.max>160?<textarea name={field.key} required maxLength={field.max}/>:<input name={field.key} required maxLength={field.max}/>}</label>)}
 <label>Limitations and identity uncertainty<textarea name="limitations" required minLength={20} maxLength={1000}/></label>
 <button>Save private assertion</button>
 </form></details>)}</section>}
 <section id="assertions"><h2>Assertion queue</h2>
 <form method="get"><label>Company ID<input name="company" pattern="[1-9][0-9]{0,17}" defaultValue={company??''}/></label><label>Kind<select name="kind" defaultValue={kind??''}><option value="">All</option>{Object.keys(kinds).map(k=><option key={k}>{k}</option>)}</select></label><button>Filter</button></form>
 {nav}{!items.length&&<p>No eligible assertions.</p>}
 {items.map(r=><article key={r.id}>
 <h3>#{r.id} · {r.kind} · {r.company}</h3>
 <p>{r.related&&'Related company: '+r.related+' · '}{r.product&&'Product: '+r.product+' · '}Source #{r.source_id} · observed {new Date(r.observed_on).toISOString().slice(0,10)}</p>
 <p>Decision: {r.decision} · {r.is_current?'current scoped confirmation':'not currently confirmed'}{r.variant_id&&' · Variant #'+r.variant_id}{r.sample_id&&' · Sample #'+r.sample_id}</p>
 <pre>{JSON.stringify(r.details,null,2)}</pre><p>Limitations: {r.limitations}</p>{r.rationale&&<p>Decision rationale: {r.rationale}</p>}
 {me.role==='reviewer'&&String(me.id)!==String(r.author_id)&&r.decision!=='withdrawn'&&<form action={reviewAssertion}>
 <input type="hidden" name="assertion" value={r.id}/>
 <label>Decision<select name="outcome" required><option value="">Choose</option>{(r.decision==='pending'?['confirmed','insufficient','contradicted']:['withdrawn']).map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Scope-specific rationale<textarea name="rationale" required minLength={30} maxLength={1500}/></label>
 <label><input name="independent" type="checkbox" required/> I checked the original source, scope, and independence for both companies.</label><button>Record decision</button>
 </form>}
 </article>)}</section></>;
}
