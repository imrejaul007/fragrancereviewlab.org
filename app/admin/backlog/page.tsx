import {redirect} from 'next/navigation';
import {user} from '../../../lib/auth';
import {query} from '../../../lib/db';
import {queue,type Filters} from '../queue';
import {addTask,moveTask} from './actions';
export const dynamic='force-dynamic';
export const metadata={title:'Research backlog',robots:{index:false,follow:false}};
const kinds=['company','product','test','document','country','comparison','research','translation','content-review'];
const statuses=['queued','collecting','review','blocked','done'];
export default async function Page({searchParams}:{searchParams:Promise<Filters>}){
  const me=await user();
  if(!me||me.role==='consumer')redirect('/account');
  const p=await searchParams;
  const kind=typeof p.kind==='string'&&kinds.includes(p.kind)?p.kind:null;
  const status=typeof p.status==='string'&&statuses.includes(p.status)?p.status:null;
  const search=typeof p.q==='string'?p.q.trim().slice(0,120):'';
  const {items:rows,nav}=await queue('/admin/backlog',p,'tasks','research tasks',
    `SELECT id,kind,title,country,status,source_url,notes,record_id FROM research_tasks
     WHERE ($1::text IS NULL OR kind=$1) AND ($2::text IS NULL OR status=$2)
     AND ($3::text='' OR strpos(lower(title),lower($3))>0 OR strpos(lower(coalesce(country,'')),lower($3))>0)
     ORDER BY created_at DESC,id DESC`,[kind,status,search]);
  const counts=await query('SELECT kind,status,count(*)::int AS count FROM research_tasks GROUP BY kind,status ORDER BY kind,status');
  return <>
    <h1>Research backlog</h1><p>Private collection queue, not public findings. Completion requires a published record and separate reviewer.</p>
    <a href="/admin">Editorial workspace</a> · <a href="/admin/leads">Company lead import</a>
    {me.role==='editor'&&<form action={addTask}>
      <label>Task title<input name="title" required/></label>
      <label>Type<select name="kind">{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Country code<input name="country" maxLength={2}/></label>
      <label>Source URL<input name="source" type="url"/></label>
      <label>Evidence to collect<textarea name="notes"/></label><button>Add research task</button>
    </form>}
    <h2 id="tasks">Queue status</h2><p>{counts.map(r=>r.kind+' / '+r.status+': '+r.count).join(' · ')||'No tasks recorded yet.'}</p>
    <form method="get">
      <label>Title or country code<input name="q" defaultValue={search} maxLength={120}/></label>
      <label>Type<select name="kind" defaultValue={kind??''}><option value="">All</option>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Status<select name="status" defaultValue={status??''}><option value="">All</option>{statuses.map(k=><option key={k}>{k}</option>)}</select></label>
      <button>Search tasks</button>
    </form>{nav}
    {!rows.length&&<p>No matching tasks.</p>}
    {rows.map(r=><article key={r.id}><h3>{r.title}</h3><p>#{r.id} · {r.kind} · {r.country} · {r.status}</p><p>{r.source_url}</p><p style={{whiteSpace:'pre-wrap'}}>{r.notes}</p>
      {r.status!=='done'&&<form action={moveTask}>
        <input type="hidden" name="id" value={r.id}/>
        <label>Status<select name="status" defaultValue={r.status}>{['queued','collecting','review','blocked',...(me.role==='reviewer'?['done']:[])].map(k=><option key={k}>{k}</option>)}</select></label>
        {me.role==='reviewer'&&<label>Published record ID (required to complete)<input name="record"/></label>}
        <button>Update</button>
      </form>}
    </article>)}
  </>;
}
