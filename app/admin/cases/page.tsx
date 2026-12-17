import Link from 'next/link';
import {redirect} from 'next/navigation';
import {user} from '../../../lib/auth';
import {queue,type Filters} from '../queue';
import {signalColumns} from '../../../lib/moderation-cases.mjs';
import {startCase,moveCase} from './actions';
export const dynamic='force-dynamic';
export const metadata={title:'Review integrity and disputes',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<Filters>}){
 const me=await user();if(me?.role!=='reviewer')redirect('/account');
 const p=await searchParams;
 const id=typeof p.id==='string'&&/^[1-9]\d{0,17}$/.test(p.id)?p.id:null;
 const kind=typeof p.kind==='string'&&['review','complaint','response','correction'].includes(p.kind)?p.kind:null;
 const {items,nav}=await queue('/admin/cases',p,'submissions','case submissions',
  `SELECT s.id,s.kind,s.status,s.body,r.title,c.id AS case_id,c.reason,coalesce(e.status,'open') AS case_status,e.note,e.reviewer_id,
    ${signalColumns}
    FROM submissions s JOIN records r ON r.id=s.record_id LEFT JOIN submission_cases c ON c.submission_id=s.id
    LEFT JOIN LATERAL(SELECT status,note,reviewer_id FROM case_events WHERE case_id=c.id ORDER BY id DESC LIMIT 1)e ON true
    WHERE ($1::bigint IS NULL OR s.id=$1) AND ($2::text IS NULL OR s.kind=$2) AND s.account_id<>$3
    AND NOT EXISTS(SELECT 1 FROM reviewer_recusals x WHERE x.reviewer_id=$3 AND x.company_id=coalesce(r.parent_id,r.id))
    ORDER BY s.id DESC`,[id,kind,me.id]);
 return <>
 <Link href="/admin">Editorial workspace</Link><h1>Review integrity and disputes</h1>
 <p>Private human-led triage. Repeated wording or a cluster of reviews within a 48-hour window may reflect ordinary activity. They are not proof of fraud and must not be used as automatic rejection or a public allegation. Inspect evidence and allow right of reply. Case notes must exclude private identifiers and credentials.</p>
 {p.message&&<p role="status">{p.message}</p>}
 <section id="submissions"><h2>Submission cases</h2>
 <form method="get"><label>Submission ID<input name="id" defaultValue={id??''} pattern="[1-9][0-9]{0,17}"/></label><label>Kind<select name="kind" defaultValue={kind??''}><option value="">All</option>{['review','complaint','response','correction'].map(k=><option key={k}>{k}</option>)}</select></label><button>Filter</button></form>
 {nav}{!items.length&&<p>No eligible submissions.</p>}
 {items.map(r=><article key={r.id}>
 <h3>{r.title} · {r.kind}</h3><p>Submission #{r.id} · moderation {r.status} · {r.case_id?'case '+r.case_status:'no case opened'}</p>
 <p>{r.body}</p>
 {r.kind==='review'&&<p>Integrity prompts: {r.duplicate_text} other accounts with identical normalized text for this subject; {r.window_count} reviews (including this one) in the 48-hour window.</p>}
 {r.case_id?<><p>Case #{r.case_id}: {r.reason}</p>{r.note&&<p>Latest event: {r.note}</p>}
 <form action={moveCase}><input type="hidden" name="case" value={r.case_id}/>
 <label>Next case state<select name="status" required><option value="">Choose</option>{(r.case_status==='resolved'?String(r.reviewer_id)!==String(me.id)?['reopened']:[]:['investigating','awaiting-evidence','resolved'].filter(x=>x!==r.case_status)).map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Private rationale<textarea name="note" required minLength={30} maxLength={1500}/></label><label><input type="checkbox" name="independent" required/> I have checked the evidence, independence, and appropriate right of reply.</label><button>Record case event</button></form>
 </>:<form action={startCase}><input type="hidden" name="submission" value={r.id}/><label>Reason to open case<textarea name="reason" required minLength={30} maxLength={1500}/></label><button>Open private case</button></form>}
 </article>)}
 </section>
 </>;
}
