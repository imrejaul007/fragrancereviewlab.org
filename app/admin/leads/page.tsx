import {redirect} from 'next/navigation';
import Link from 'next/link';
import {user} from '../../../lib/auth';
import {query} from '../../../lib/db';
import leads from '../../../content/research-leads.json';
import {roles} from '../../../lib/lead-import.mjs';
import {queueLead,importLeads} from './actions';
export const dynamic='force-dynamic';
export const metadata={title:'Research leads',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{message?:string}>}){
  const me=await user();
  if(!me||me.role==='consumer')redirect('/account');
  const p=await searchParams;
  const tasks=await query('SELECT lead_key,status FROM research_tasks WHERE lead_key=ANY($1::text[])',[leads.map(l=>l.key)]);
  const [{total}]=await query("SELECT count(*) AS total FROM research_tasks WHERE lead_key LIKE 'import-%'");
  const queued=new Map(tasks.map(t=>[t.lead_key,t.status]));
  return <>
    <Link href="/admin">Editorial workspace</Link>
    <h1>Company research leads</h1>
    <p>{leads.length} curated leads · {total} additional imported candidate tasks. Source listings do not verify quality, business ownership or safety. No endorsement, independent test or rating is implied.</p>
    <Link href="/admin/backlog?kind=company">Company evidence collection tasks</Link> · <Link href="/industry-associations">Industry associations</Link>
    {p.message&&<p role="status">{p.message}</p>}
    {me.role==='editor'&&<section>
      <h2>Import sourced company candidates</h2>
      <p>Import 1–50 candidates at a time from sources you are permitted to use. Provide the actual observation date, country, role and scope. Exact candidate duplicates are skipped; aliases and legal entities still require human review. Never paste private contact data or credentials.</p>
      <p>Accepted roles: {roles.join(', ')}.</p>
      <details><summary>JSON format example (fictional; replace with genuine sources)</summary><pre>{JSON.stringify([{name:"Example fragrance supplier",country:"IN",role:"wholesaler",website:"https://example.org",source:"https://example.org/listing",observed:"2025-01-01",scope:"Source listing cites a wholesale fragrance activity; legal identity is not verified.",registration:""}],null,2)}</pre></details>
      <form action={importLeads}>
        <label>JSON candidate array<textarea name="batch" required maxLength={100000} rows={8}/></label>
        <label><input type="checkbox" name="sourceChecked" required/> I checked the source access and scope, and these are candidate records, not reviews.</label>
        <button>Validate and queue batch</button>
      </form>
    </section>}
    {leads.map(l=><article key={l.key}>
      <h2>{l.name}</h2><p>{l.country??'Country to verify'} · {l.sourceType}</p><p>{l.scope}</p><p>{l.status} · source reference date {l.observed}</p>
      {l.website&&<><a href={l.website} rel="noreferrer">Company website</a> · </>}
      <a href={l.source} rel="noreferrer">Source</a><p>Task: {queued.get(l.key)??'Not queued'}</p>
      {me.role==='editor'&&!queued.has(l.key)&&<form action={queueLead}><input type="hidden" name="key" value={l.key}/><button>Queue investigation</button></form>}
    </article>)}
  </>;
}
