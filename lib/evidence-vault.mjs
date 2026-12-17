import {numericId} from './evidence-policy.mjs';
import {sealEvidence,openEvidence} from './vault-crypto.mjs';
// Both upload and initial review serialize on the observation key. Caller
// performs this operation inside one transaction.
export async function addFile(c,actor,{observation,label,bytes},key){
  numericId(observation);
  if(typeof label!=='string'||label.trim().length<2||label.trim().length>120||label.includes('\0'))
    throw Error('Private file label required');
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended('source-observation:'||$1::text,0))",[observation]);
  const {rowCount}=await c.query(`SELECT 1 FROM source_observations o JOIN accounts a ON a.id=o.author_id AND a.role='editor' AND a.closed_at IS NULL
    WHERE o.id=$1 AND o.author_id=$2 AND o.category NOT IN ('reputation','social') AND NOT EXISTS (SELECT 1 FROM source_decisions d WHERE d.observation_id=o.id)`,[observation,actor]);
  if(!rowCount)throw Error('Own pending observation required; provider PDF retention is disabled');
  const count=(await c.query('SELECT count(*)::int AS n FROM evidence_files WHERE observation_id=$1',[observation])).rows[0].n;
  if(count>=5)throw Error('Observation file limit reached');
  const r=sealEvidence(bytes,key,observation,actor);
  const {rows:[file]}=await c.query(`INSERT INTO evidence_files(observation_id,uploader_id,label,sha256,key_id,bytes,nonce,tag,ciphertext)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(observation_id,sha256) DO NOTHING RETURNING id`,
    [observation,actor,label.trim(),r.sha256,r.key_id,r.bytes,r.nonce,r.tag,r.ciphertext]);
  if(!file)throw Error('File already retained');
  await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'evidence-file-retained',$2)",[actor,'evidence-file:'+file.id]);
  return file.id;
}
// No signed URLs or public object access. The same scoped authorization is
// applied before reading encrypted bytes or displaying the private file list.
export const fileAccess = `(o.category NOT IN ('reputation','social') AND (a.role='editor' AND o.author_id=a.id OR
  a.role='reviewer' AND o.author_id<>a.id AND NOT EXISTS(SELECT 1 FROM reviewer_recusals x WHERE x.reviewer_id=a.id AND x.company_id=o.company_id)))`;
export async function readFile(c,actor,id,key){
  numericId(id);
  const {rows:[row]}=await c.query(`SELECT f.* FROM evidence_files f
    JOIN source_observations o ON o.id=f.observation_id
    JOIN accounts a ON a.id=$2 AND a.closed_at IS NULL
    WHERE f.id=$1 AND ${fileAccess}`,[id,actor]);
  if(!row)return null;
  const bytes=openEvidence(row,key);
  await c.query("INSERT INTO audit_events(actor_id,action,subject) VALUES($1,'evidence-file-accessed',$2)",[actor,'evidence-file:'+id]);
  return bytes;
}
