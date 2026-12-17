import {numericId} from './evidence-policy.mjs';
// These are review prompts, not evidence of fraud. No device/IP profiling.
const norm=a=>"lower(regexp_replace(trim("+a+".body),'[[:space:]]+',' ','g'))";
export const signalColumns = `CASE WHEN s.kind='review' THEN (SELECT count(*)::int FROM submissions q
 WHERE q.record_id=s.record_id AND q.id<>s.id AND q.account_id<>s.account_id
   AND q.kind='review' AND q.status IN ('pending','published')
   AND md5(${norm('q')})=md5(${norm('s')}) AND ${norm('q')}=${norm('s')}) ELSE 0 END AS duplicate_text,
 CASE WHEN s.kind='review' THEN (SELECT count(*)::int FROM submissions q WHERE q.record_id=s.record_id
   AND q.kind='review' AND q.status IN ('pending','published') AND q.created_at BETWEEN s.created_at-interval '24 hours' AND s.created_at+interval '24 hours') ELSE 0 END AS window_count`;
function text(v){
 if(typeof v!=='string'||v.trim().length<30||v.trim().length>1500||v.includes('\0'))throw Error('Case rationale required');
 return v.trim();
}
async function subject(c,id,reviewer){
 const {rows:[r]}=await c.query(`SELECT s.id,s.kind,s.status FROM submissions s
  JOIN records r ON r.id=s.record_id JOIN accounts a ON a.id=$2 AND a.role='reviewer' AND a.closed_at IS NULL
  WHERE s.id=$1 AND s.account_id<>$2
  AND NOT EXISTS(SELECT 1 FROM reviewer_recusals x WHERE x.reviewer_id=$2 AND x.company_id=coalesce(r.parent_id,r.id))
  FOR UPDATE OF s`,[id,reviewer]);
 if(!r)throw Error('Independent eligible reviewer required');
 return r;
}
export async function openCase(c,reviewer,input){
 const id=numericId(input.submission),reason=text(input.reason);
 const s=await subject(c,id,reviewer);
 const kind=s.kind==='review'?'review-integrity':s.kind;
 const {rows:[row]}=await c.query(`INSERT INTO submission_cases(submission_id,opened_by,case_kind,reason)
  VALUES($1,$2,$3,$4) ON CONFLICT(submission_id) DO NOTHING RETURNING id`,[id,reviewer,kind,reason]);
 if(!row)throw Error('Case already exists');
 await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'case-opened',$2)",[reviewer,'case:'+row.id]);
 return row.id;
}
export async function updateCase(c,reviewer,input){
 const id=numericId(input.case),status=input.status,note=text(input.note);
 if(!['investigating','awaiting-evidence','resolved','reopened'].includes(status)||input.independent!=='on')throw Error('Independent case decision required');
 const {rows:[row]}=await c.query('SELECT submission_id FROM submission_cases WHERE id=$1',[id]);
 if(!row)throw Error('Case unavailable');
 await subject(c,row.submission_id,reviewer); // serialize case state and moderation
 const {rows:[last]}=await c.query('SELECT status,reviewer_id FROM case_events WHERE case_id=$1 ORDER BY id DESC LIMIT 1',[id]);
 if(last?.status==='resolved'){
  if(status!=='reopened'||String(last.reviewer_id)===String(reviewer))throw Error('A different eligible reviewer must reopen a resolved case');
 }else if(status==='reopened'||status===last?.status)throw Error('Invalid case transition');
 await c.query('INSERT INTO case_events(case_id,reviewer_id,status,note) VALUES($1,$2,$3,$4)',[id,reviewer,status,note]);
 await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)",[reviewer,'case-'+status,'case:'+id]);
}
export async function checkModeration(c,id,reviewer){
 const target=await subject(c,id,reviewer);
 if(target.status!=='pending')throw Error('Submission is not pending');
 const {rows:[row]}=await c.query(`SELECT coalesce((SELECT e.status FROM case_events e WHERE e.case_id=c.id ORDER BY e.id DESC LIMIT 1),'open') AS state
   FROM submission_cases c WHERE c.submission_id=$1`,[id]);
 if(row&&row.state!=='resolved')throw Error('Resolve the open case before moderating the submission');
 return target.kind;
}
