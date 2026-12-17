import Link from 'next/link';
import {redirect} from 'next/navigation';
import {user} from '../../../lib/auth';
import {queue,type Filters} from '../queue';
import {providerGroups} from '../../../lib/provider-permissions.mjs';
import {propose,decide} from './actions';
export const dynamic='force-dynamic';
export const metadata={title:'Private provider permissions',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<Filters>}){
 const me=await user();if(!me||me.role==='consumer')redirect('/account');
 const p=await searchParams;
 const {items,nav}=await queue('/admin/providers',p,'permissions','provider permissions',
 `SELECT p.*,c.title, p.valid_from::text AS starts,p.retain_until::text AS expires,
 coalesce(d.outcome,'pending') AS outcome,EXISTS(SELECT 1 FROM current_provider_permissions x WHERE x.id=p.id) AS current
 FROM provider_permissions p JOIN records c ON c.id=p.company_id
 LEFT JOIN LATERAL (SELECT outcome FROM provider_permission_decisions WHERE permission_id=p.id ORDER BY id DESC LIMIT 1) d ON true
 ORDER BY p.id DESC`);
 return <>
 <Link href="/admin/evidence">Source evidence</Link><h1>Private provider permissions</h1>
 <p>Document actual written rights for private numerical research evidence only. An API key or an approval here does not authorize redistribution, review text, public scores or AI training. Use the precise company and profile, allowed access, actual collection/retention dates and an opaque permission reference. Never enter credentials or contract contents here.</p>
 <p>Numeric intake switch: {process.env.FRL_EXTERNAL_AGGREGATES_ENABLED==='true'?'Enabled subject to independently approved scope':'Off'}. No external fetch is performed.</p>
 {p.message&&<p role="status">{p.message}</p>}
 {me.role==='editor'&&<form action={propose}>
 <label>Company record ID<input name="company" pattern="[1-9][0-9]{0,17}" required/></label>
 <label>Evidence category<select name="category" required><option value="reputation">Review platform</option><option value="social">Social media</option></select></label>
 <label>Named provider<select name="platform" required>{Object.entries(providerGroups).map(([g,values])=><optgroup key={g} label={g}>{values.map(v=><option key={v}>{v}</option>)}</optgroup>)}</select></label>
 <label>Exact profile or handle<input name="profile" required maxLength={160}/></label>
 <label>Access method<select name="access" required><option value="authorized-api">Authorized API</option><option value="licensed-export">Licensed export</option></select></label>
 <label>Permission case reference<input name="permissionRef" required pattern="[A-Za-z0-9_\\-]{6,64}"/></label>
 <label>Earliest permitted collection date<input name="validFrom" type="date" required/></label>
 <label>Last permitted retention date<input name="retainUntil" type="date" required/></label>
 <label>Written scope and restrictions (no contract text)<textarea name="scope" minLength={30} maxLength={1000} required/></label>
 <label><input type="checkbox" name="attested" required/> I verified actual written rights for this exact private retention scope.</label>
 <button>Propose permission</button></form>}
 <section id="permissions"><h2>Permission decisions</h2>{nav}{!items.length&&<p>No permission cases recorded.</p>}
 {items.map(r=><article key={r.id}><h3>{r.title} · {r.platform}</h3><p>{r.profile} · {r.permission_ref} · {r.starts} to {r.expires} · {r.outcome} · {r.current?'Current':'Not current'}</p><p>{r.scope}</p>
 {me.role==='reviewer'&&String(r.author_id)!==String(me.id)&&['pending','approved'].includes(r.outcome)&&<form action={decide}>
 <input type="hidden" name="permission" value={r.id}/>
 <label>Decision<select name="outcome" required>{(r.outcome==='pending'?['approved','rejected']:['revoked']).map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Independent scope and permission rationale<textarea name="rationale" minLength={30} maxLength={1000} required/></label>
 <label><input type="checkbox" name="independent" required/> I examined the actual permission, confirmed its limitations and have no conflict.</label><button>Record decision</button></form>}
 </article>)}</section>
 <p>Expired or revoked rights stop new retention and source confirmation. Arrange contractual deletion, source withdrawal, cache reconciliation, backups and any required preservation with the real operator; this register does not erase historical data.</p>
 </>;
}
