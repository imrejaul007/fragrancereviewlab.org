'use server';import {redirect} from 'next/navigation';import {user,originOK} from '../../../lib/auth';import {transaction} from '../../../lib/db';import leads from '../../../content/research-leads.json';
export async function queueLead(f:FormData){if(!await originOK())throw Error('Invalid origin');const me=await user();if(me?.role!=='editor')throw Error('Forbidden');const lead=leads.find(l=>l.key===String(f.get('key')??''));if(!lead)throw Error('Unknown lead');await transaction(async c=>{const r=await c.query("INSERT INTO research_tasks(kind,title,country,source_url,notes,created_by,lead_key) VALUES('company',$1,$2,$3,$4,$5,$6) ON CONFLICT(lead_key) WHERE lead_key IS NOT NULL DO NOTHING RETURNING id",[lead.name,lead.country,lead.source,lead.scope+' Check conflicts, corporate registration, exact supply role, evidence and right of reply.',me.id,lead.key]);if(r.rowCount)await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'lead-queued',$2)",[me.id,'task:'+r.rows[0].id]);});redirect('/admin/leads');}
import {parseLeads,enqueueLeads} from '../../../lib/lead-import.mjs';
import regions from '../../../content/country-coverage.json';
export async function importLeads(f:FormData){
  if(!await originOK()) throw Error('Invalid origin');
  const me=await user();
  if(me?.role!=='editor') throw Error('Forbidden');
  if(f.get('sourceChecked')!=='on') redirect('/admin/leads?message=Confirm+source+access+and+scope.');
  let message:string;
  try {
    const rows=parseLeads(f.get('batch'),Object.values(regions).flat(),leads);
    const r=await transaction(c=>enqueueLeads(c,me.id,rows));
    message=r.inserted+' candidates queued; '+r.duplicates+' duplicates skipped.';
  } catch {
    message='Batch rejected. Check JSON, country codes, role, source URL, observation date and scope. No partial batch was saved.';
  }
  redirect('/admin/leads?message='+encodeURIComponent(message));
}
