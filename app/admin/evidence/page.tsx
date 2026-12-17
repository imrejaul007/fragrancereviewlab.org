import Link from 'next/link';
import { redirect } from 'next/navigation';
import { user } from '../../../lib/auth';
import { categories, reviewOutcomes } from '../../../lib/evidence-policy.mjs';
import { queue, type Filters } from '../queue';
import { addObservation, reviewObservation } from './actions';

export const dynamic='force-dynamic';
export const metadata={title:'Private source evidence',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<Filters>}){
  const me=await user();
  if(!me||me.role==='consumer') redirect('/account');
  const p=await searchParams;
  const company=typeof p.company==='string'&&/^[1-9]\d{0,17}$/.test(p.company)?p.company:null;
  const category=typeof p.category==='string'&&Object.hasOwn(categories,p.category)?p.category:null;
  const {items,nav}=await queue('/admin/evidence',p,'observations','observations',
    `SELECT o.id,o.company_id,o.category,CASE WHEN coalesce(z.permission_current,true) THEN o.source_label ELSE 'Restricted provider observation' END AS source_label,o.author_id,o.observed_on,c.title AS company,p.title AS product,coalesce(d.outcome,'pending') AS outcome,
     coalesce(z.permission_current,true) AS permission_current,
     CASE WHEN coalesce(z.permission_current,true) THEN o.source_url END AS source_url,
     CASE WHEN coalesce(z.permission_current,true) THEN o.summary END AS summary,
     CASE WHEN coalesce(z.permission_current,true) THEN o.limitations END AS limitations,
     CASE WHEN coalesce(z.permission_current,true) THEN o.proof_ref END AS proof_ref,
     CASE WHEN coalesce(z.permission_current,true) THEN o.details END AS details,
     CASE WHEN coalesce(z.permission_current,true) THEN d.rationale END AS rationale,d.decided_at
     FROM source_observations o JOIN records c ON c.id=o.company_id LEFT JOIN records p ON p.id=o.product_id
     LEFT JOIN provider_observation_status z ON z.id=o.id
     LEFT JOIN LATERAL (SELECT outcome,rationale,decided_at FROM source_decisions WHERE observation_id=o.id ORDER BY id DESC LIMIT 1) d ON true
     WHERE ($1::bigint IS NULL OR o.company_id=$1) AND ($2::text IS NULL OR o.category=$2)
     ORDER BY o.id DESC`,[company,category]);
  return <>
    <Link href="/admin">Editorial workspace</Link> · <Link href="/admin/vault">Private encrypted evidence files</Link> · <Link href="/admin/providers">Provider permissions</Link>
    <h1>Private source evidence</h1>
    <p>Record dated evidence against the exact company, product or purchased sample. A source check is not a product safety conclusion, public endorsement or Trust Index score. Do not paste receipts, customer identities, confidential files or access links; use an opaque reference to separately controlled evidence.</p>
    <p>External platform data must be observed through permitted access. By default save only the source link, profile identity, scope and research limitations. Do not enter review text, aggregate values, screenshots or personal information unless specific written rights allow retention. Aggregate fields are accepted only after the operator enables the separate licensed-retention gate and an independently approved current permission matches the exact company, provider, profile, access and date. API access alone is not permission to store or redistribute data. The register does not fetch from these platforms.</p>
    {p.message&&<p role="status">{p.message}</p>}
    {me.role==='editor'&&<section>
      <h2>Add an observation</h2>
      <p>Use company and product IDs from the <Link href="/admin">draft queue</Link> or <Link href="/admin/research">research workspace</Link>. For procurement, first register the physical purchased sample and proof.</p>
      {Object.entries(categories).map(([key,spec])=><details key={key}>
        <summary>{spec.title}</summary>
        <form action={addObservation}>
          <input type="hidden" name="category" value={key}/>
          <label>Company record ID<input name="company" required defaultValue={company??''} pattern="[1-9][0-9]{0,17}"/></label>
          <label>Product record ID (if applicable)<input name="product" required={key==='procurement'} pattern="[1-9][0-9]{0,17}"/></label>
          <label>Source name<input name="label" required minLength={2} maxLength={160}/></label>
          <label>Public source URL<input name="url" type="url" required={['identity','listing','reputation','social'].includes(key)} maxLength={1000}/></label>
          <label>Observation date<input name="observed" type="date" required/></label>
          <label>Private case reference<input name="proof" required pattern="[A-Za-z0-9_\-]{6,64}" maxLength={64}/></label>
          {spec.fields.map(f=><label key={f.key}>{f.label}
            {f.type==='choice'?<select name={f.key} required={f.required}><option value="">Choose</option>{f.choices.map(v=><option key={v}>{v}</option>)}</select>
              :f.max>160?<textarea name={f.key} maxLength={f.max} required={f.required}/>
              :<input name={f.key} type={f.type==='date'?'date':'text'} inputMode={['decimal','integer','id'].includes(f.type)?'decimal':undefined} maxLength={f.max} required={f.required}/>}
          </label>)}
          {['reputation','social'].includes(key)&&<label><input type="checkbox" name="permissionChecked" required={key==='reputation'}/> I checked permitted access and storage scope; no review text, private user identifiers or unlicensed aggregates are included.</label>}
          <label>Observed facts and evidence context<textarea name="summary" required minLength={20} maxLength={2000}/></label>
          <label>Limitations, uncertainty and permission scope<textarea name="limitations" required minLength={15} maxLength={1000}/></label>
          <button>Save private observation</button>
        </form>
      </details>)}
    </section>}
    <section id="observations">
      <h2>Observation register</h2>
      <form method="get">
        <label>Company ID<input name="company" defaultValue={company??''} pattern="[1-9][0-9]{0,17}"/></label>
        <label>Category<select name="category" defaultValue={category??''}><option value="">All categories</option>{Object.entries(categories).map(([key,spec])=><option key={key} value={key}>{spec.title}</option>)}</select></label>
        <button>Filter</button>
      </form>
      {nav}
      {!items.length&&<p>No observations in this selection.</p>}
      {items.map(r=><article key={r.id}>
        <h3>{r.source_label} · {r.category}</h3>
        <p>#{r.id} · {r.company} (#{r.company_id}){r.product?' · '+r.product:''} · {String(new Date(r.observed_on).toISOString().slice(0,10))} · {r.outcome}</p>
        {r.permission_current?<><p>{r.source_url??'Confidential source — case reference only'}</p>
        <p>{r.summary}</p><p>Limitations: {r.limitations}</p>
        <details><summary>Structured evidence and private reference</summary><p>{r.proof_ref}</p><pre>{JSON.stringify(r.details,null,2)}</pre></details></>:<p>Numerical provider evidence withheld: no matching current permission. Review withdrawal and authorized retention remediation; no metric values displayed.</p>}
        {r.rationale&&<p>Latest decision: {r.rationale}</p>}
        {me.role==='reviewer'&&String(r.author_id)!==String(me.id)&&r.outcome!=='withdrawn'&&
          <form action={reviewObservation}>
            <input type="hidden" name="observation" value={r.id}/>
            <label>Decision<select name="outcome" required><option value="">Choose</option>{(r.outcome==='pending'?(r.permission_current?reviewOutcomes.filter(x=>x!=='withdrawn'):['insufficient']):['withdrawn']).map(v=><option key={v}>{v}</option>)}</select></label>
            <label>Scope-specific decision rationale<textarea name="rationale" required minLength={30} maxLength={2000}/></label>
            <label><input type="checkbox" name="independent" required/> I inspected the original evidence, confirmed the subject and date, and have no conflict of interest.</label>
            <button>Record independent decision</button>
          </form>}
      </article>)}
    </section>
  </>;
}
