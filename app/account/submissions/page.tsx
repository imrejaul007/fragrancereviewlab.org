import Link from 'next/link';
import {redirect} from 'next/navigation';
import {user} from '../../../lib/auth';
import {queue,type Filters} from '../../admin/queue';
export const dynamic='force-dynamic';
export const metadata={title:'My submission status',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<Filters>}){
 const me=await user();if(!me)redirect('/account');
 const {items,nav}=await queue('/account/submissions',await searchParams,'submissions','your submissions',
  `SELECT s.id,s.kind,s.status,s.created_at,r.title,s.purchase_status,c.id AS case_id,
     coalesce((SELECT e.status FROM case_events e WHERE e.case_id=c.id ORDER BY e.id DESC LIMIT 1),'open') AS case_status
    FROM submissions s JOIN records r ON r.id=s.record_id LEFT JOIN submission_cases c ON c.submission_id=s.id
    WHERE s.account_id=$1 ORDER BY s.id DESC`,[me.id]);
 return <><Link href="/account">Your account</Link><h1>My submission status</h1>
 <p>Each status refers to a submission only. A resolved case does not automatically publish a review or prove a claim. For further evidence or an appeal, use the existing contact or correction process. Never include private receipts or credentials in public text.</p>
 <section id="submissions">{nav}{!items.length&&<p>No submissions.</p>}
 {items.map(r=><article key={r.id}><h2>{r.title}</h2><p>#{r.id} · {r.kind} · {new Date(r.created_at).toISOString().slice(0,10)} · moderation: {r.status}</p>{r.kind==='review'&&<p>Purchase: {r.purchase_status}</p>}{r.case_id&&<p>Case: {r.case_status}</p>}</article>)}
 </section></>;
}
