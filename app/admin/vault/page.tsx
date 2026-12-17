import Link from 'next/link';
import {redirect} from 'next/navigation';
import {user} from '../../../lib/auth';
import {queue,type Filters} from '../queue';
import {fileAccess} from '../../../lib/evidence-vault.mjs';
import {vaultReady,uploadsReady} from '../../../lib/vault-crypto.mjs';
export const dynamic='force-dynamic';
export const metadata={title:'Private evidence vault',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<Filters>}){
 const me=await user();if(!me||me.role==='consumer')redirect('/account');
 const p=await searchParams;
 const {items,nav}=await queue('/admin/vault',p,'files','evidence files',
   `SELECT f.id,f.observation_id,f.label,f.sha256,f.bytes,f.created_at,c.title
    FROM evidence_files f JOIN source_observations o ON o.id=f.observation_id JOIN records c ON c.id=o.company_id
    JOIN accounts a ON a.id=$1 AND a.closed_at IS NULL WHERE ${fileAccess} ORDER BY f.id DESC`,[me.id]);
 return <>
 <Link href="/admin/evidence">Source evidence register</Link><h1>Private evidence vault</h1>
 <p>Restricted original evidence, encrypted before storage. PDFs only, maximum 2 MiB each and five files per pending observation. Do not upload personal or unrelated information, credentials or files without permission. Verify and scan originals using approved procedures; this portal does not certify PDFs as safe. Downloads are audited, not public. External review and social platform PDFs are not accepted or available through this vault; use permitted source references. Historical files require owner-led rights remediation.</p>
 <p>Vault: {vaultReady()?'Configured':'Disabled or missing key'} · Uploads: {uploadsReady()?'Enabled':'Disabled'}.</p>
 {p.message&&<p role="status">{p.message}</p>}
 {me.role==='editor'&&uploadsReady()&&<form method="post" action="/api/admin/evidence-files" encType="multipart/form-data">
 <label>Own pending observation ID<input name="observation" required pattern="[1-9][0-9]{0,17}"/></label>
 <label>Non-sensitive evidence label<input name="label" required minLength={2} maxLength={120}/></label>
 <label>PDF original<input name="file" type="file" accept="application/pdf,.pdf" required/></label>
 <label><input name="checked" type="checkbox" required/> I am authorized to retain the original and have followed the approved private scanning, minimization and retention process.</label>
 <button>Encrypt and retain PDF</button>
 </form>}
 <section id="files"><h2>Retained files</h2>{nav}{!items.length&&<p>No accessible files.</p>}
 {items.map(r=><article key={r.id}><h3>{r.label}</h3><p>{r.title} · observation #{r.observation_id} · {r.bytes} bytes</p><p>SHA-256: <code>{r.sha256}</code></p>
 {vaultReady()&&<a href={'/api/admin/evidence-files/'+r.id}>Download private PDF</a>}</article>)}
 </section></>;
}
